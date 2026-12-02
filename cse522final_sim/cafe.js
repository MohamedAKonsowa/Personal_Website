"use strict";

const [ARRIVAL, WEB_START, WEB_END, DB_START, DB_END] = [0, 1, 2, 3, 4];

function createReplay(data) {
  const events = data.jobs.flatMap(([arr, ws, we, ds, de], id) => [
    [arr, ARRIVAL, id], [ws, WEB_START, id], [we, WEB_END, id],
    ...(ds < 0 ? [] : [[ds, DB_START, id], [de, DB_END, id]])
  ]);
  // At a shared timestamp, completions free servers before new services start.
  // The view only shows resulting states, never intermediate zero-duration states.
  const order = [2, 3, 0, 4, 1];
  events.sort((a, b) => a[0] - b[0] || order[a[1]] - order[b[1]] || a[2] - b[2]);

  function initial() {
    return {
      time: 0, cursor: 0, arrived: 0, direct: 0, via: 0,
      queues: [[], []], serving: [null, null], busy: [0, 0],
      measured: 0, sojourn: 0, handoff: -Infinity, history: [[0, 0, 0]], exits: [],
      handoffs: []
    };
  }
  let state = initial();

  function integrate(time) {
    const duration = Math.max(0, time - Math.max(state.time, data.t0));
    for (let i = 0; i < 2; i++) {
      if (state.serving[i] !== null) state.busy[i] += duration;
    }
    state.time = time;
  }

  function apply([time, kind, id]) {
    if (kind === ARRIVAL) {
      state.arrived++;
      state.queues[0].push(id);
    } else if (kind === WEB_START || kind === DB_START) {
      const i = kind === WEB_START ? 0 : 1;
      if (state.serving[i] !== null || state.queues[i].shift() !== id) {
        throw new Error(`Invalid service start for order ${id + 1}`);
      }
      state.serving[i] = id;
    } else {
      const i = kind === WEB_END ? 0 : 1;
      if (state.serving[i] !== id) throw new Error(`Invalid completion for order ${id + 1}`);
      state.serving[i] = null;
      if (!i && data.jobs[id][3] >= 0) {
        state.queues[1].push(id);
        state.handoff = time;
        state.handoffs.push([time, id]);
        if (state.handoffs.length > 64) state.handoffs.shift();
      } else {
        if (i) state.via++;
        else state.direct++;
        state.exits.push([time, id, i]);
        if (state.exits.length > 16) state.exits.shift();
        if (id >= data.warmup) {
          state.measured++;
          state.sojourn += time - data.jobs[id][0];
        }
      }
    }
  }

  function seek(time) {
    const end = Math.min(data.t1, Math.max(0, time));
    if (end < state.time) state = initial();
    while (state.cursor < events.length && events[state.cursor][0] <= end) {
      const event = events[state.cursor++];
      integrate(event[0]);
      apply(event);
      if (events[state.cursor]?.[0] !== event[0]) {
        const previous = state.history.at(-1);
        const [web, db] = state.queues.map((queue) => queue.length);
        if (previous[1] !== web || previous[2] !== db) state.history.push([event[0], web, db]);
      }
    }
    integrate(end);
    return state;
  }

  return {
    seek,
    step: () => seek(events[state.cursor]?.[0] ?? data.t1),
    recent: (limit) => events.slice(Math.max(0, state.cursor - limit), state.cursor).reverse(),
    get state() { return state; },
    metrics() {
      const span = Math.max(0, state.time - data.t0);
      return {
        mean: state.measured ? state.sojourn / state.measured : null,
        web: span ? state.busy[0] / span : null,
        db: span ? state.busy[1] / span : null
      };
    }
  };
}

function mountCafe(data) {
  const get = (id) => document.getElementById(id);
  if (!data) {
    get("phase").textContent = "Could not load trace.js";
    for (const control of document.querySelectorAll("button, input, select")) control.disabled = true;
    return;
  }

  const replay = createReplay(data);
  const stations = ["web", "db"].map((name) => ({
    service: get(`${name}-serving`), progress: get(`${name}-progress`),
    count: get(`${name}-count`), queue: get(`${name}-queue`)
  }));
  const text = (id, value) => {
    const node = get(id);
    if (node.textContent !== value) node.textContent = value;
  };
  const count = (value) => value.toLocaleString("en-US");
  const sec = (value) => `${value.toFixed(3)} s`;
  const ms = (value) => `${(value * 1000).toFixed(2)} ms`;
  const percent = (value) => `${(value * 100).toFixed(2)}%`;
  const labels = ["Arrived", "Started web service", "Finished web service", "Started database service", "Exited after database"];
  const lastArrival = data.jobs.at(-1)[0];
  const slider = get("seek");
  // Normalize the slider so End reaches the last timestamp without rounding it.
  slider.step = "0.0001";
  get("order").max = data.jobs.length;
  text("boundary", sec(data.t0));

  let selected = null;
  let playing = false;
  let speed = Number(get("speed").value);
  let anchorWall = 0;
  let anchorSim = 0;
  let frame = 0;
  let previousCursor = -1;
  let previousSelection = null;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const figures = new Map();
  const room = get("room");
  const guests = get("guests");
  const walks = new Map();
  let lastHandoff = -Infinity;

  function showView(cafe) {
    get("cafe-view").hidden = !cafe;
    get("data-view").hidden = cafe;
    get("show-cafe").setAttribute("aria-pressed", String(cafe));
    get("show-data").setAttribute("aria-pressed", String(!cafe));
    render();
  }

  function trackHandoffs(handoff, handoffs, animate, kitchenLine, kitchenServing) {
    if (!animate) {
      walks.clear();
      lastHandoff = handoff;
      return;
    }
    if (handoff === lastHandoff) return;
    const now = performance.now();
    const duration = speed <= .035 ? 3200 : speed <= .08 ? 2700 : speed <= .2 ? 2200 : 1800;
    for (const [at, id] of handoffs) {
      if (at <= lastHandoff) continue;
      const node = figures.get(id);
      // Fast-forward can skip a customer's web state. Never invent a walker
      // for a customer who wasn't drawn at the web counter or in its line.
      if (!node || node.dataset.stage !== "0" || walks.has(id)) continue;
      const matrix = new DOMMatrixReadOnly(getComputedStyle(node).transform);
      node.getAnimations().forEach((animation) => animation.cancel());
      const index = kitchenLine.indexOf(id);
      const waiting = id !== kitchenServing && index >= 0;
      walks.set(id, {
        now, duration, x: matrix.e, y: matrix.f, pickupAt: null,
        dwell: speed <= .08 ? 650 : 420,
        pickupDuration: speed <= .08 ? 1850 : 1250,
        toX: waiting ? 523 - Math.min(index, 6) * 23 : 551,
        toY: waiting ? 237 : 212
      });
    }
    lastHandoff = handoff;
  }

  function drawRoom({ time, queues, serving, exits, handoff, handoffs }) {
    const shown = !get("cafe-view").hidden;
    const animate = playing && !reducedMotion.matches;
    trackHandoffs(handoff, handoffs, shown && animate, queues[1], serving[1]);
    if (!shown) return;
    room.classList.toggle("is-playing", animate);
    room.style.setProperty("--shuffle", speed <= .035 ? "540ms" : speed <= .08 ? "350ms" : "90ms");
    room.style.setProperty("--gesture", speed <= .08 ? ".68s" : ".32s");
    get("cashier").classList.toggle("busy", serving[0] !== null);
    get("cook").classList.toggle("busy", serving[1] !== null);
    const visible = new Set();
    function figure(id, x, y, stage, walking = 0, onHandoff = false) {
      if (walks.has(id) && !onHandoff) return;
      let node = figures.get(id);
      if (!node) {
        node = document.createElementNS("http://www.w3.org/2000/svg", "use");
        node.setAttribute("href", "#guest");
        node.classList.add("guest");
        node.dataset.order = id + 1;
        node.style.color = id < data.warmup ? "#72847a" : "#285c9e";
        guests.append(node);
        figures.set(id, node);
        // Only animate true new arrivals, not customers revealed by seeking or switching views.
        const age = (time - data.jobs[id][0]) / speed;
        if (animate && speed <= .08 && stage === 0 && age < .09) {
          const dx = 60 - x, dy = 199 - y;
          node.animate([
            { translate: `${dx}px ${dy}px`, opacity: 0 },
            { translate: `${dx * .72}px ${dy * .72}px`, opacity: 1, offset: .28 },
            { translate: "0px 0px", opacity: 1 }
          ], { duration: speed <= .035 ? 760 : 470, easing: "ease-out" });
        }
      }
      visible.add(id);
      node.dataset.stage = onHandoff ? "transfer" : String(stage);
      node.classList.toggle("walking", onHandoff || walking > 0);
      if (!onHandoff) node.style.opacity = "";
      const bob = animate && walking ? -1.8 * Math.abs(Math.sin(walking * Math.PI * 13)) : 0;
      node.style.transform = `translate(${x}px, ${y + bob}px)`;
    }

    queues.forEach((queue, i) => {
      const counter = i ? 551 : 257;
      queue.slice(0, 7).forEach((id, n) => figure(id, counter - 28 - n * 23, 237, i));
      text(i ? "scene-db-count" : "scene-web-count", `${count(queue.length)} waiting`);
      if (serving[i] !== null) figure(serving[i], counter, 212, i);
    });
    // Exiting figures are decorative; the departures already counted at their exact time.
    if (animate && speed <= 1) {
      const wallSeconds = speed <= .035 ? 3.1 : speed <= .08 ? 1.9 : speed <= .2 ? 1.2 : .75;
      const duration = speed * wallSeconds;
      for (const [leave, id, stage] of exits) {
        const p = (time - leave) / duration;
        if (p >= 1 || !figures.has(id)) continue;
        const start = stage ? 551 : 257;
        const y = stage ? 211 : 211 + 75 * Math.sin(Math.PI * p) ** .7;
        figure(id, start + (739 - start) * p, y, stage, p);
      }
    }
    const now = performance.now();
    for (const [id, walk] of walks) {
      if (walk.pickupAt !== null) {
        const elapsed = now - walk.pickupAt;
        const p = Math.min(1, elapsed / walk.pickupDuration);
        const x = walk.toX + (739 - walk.toX) * p;
        const y = walk.toY + (199 - walk.toY) * p + 5 * Math.sin(Math.PI * p);
        figure(id, x, y, 1, p, true);
        const node = figures.get(id);
        node.dataset.stage = "pickup";
        const fade = Math.max(0, Math.min(1, (elapsed - walk.pickupDuration) / 180));
        node.style.opacity = 1 - fade;
        if (fade === 1) {
          walks.delete(id);
          visible.delete(id);
        }
        continue;
      }

      const elapsed = now - walk.now;
      const p = Math.min(1, elapsed / walk.duration);
      const x = walk.x + (walk.toX - walk.x) * p;
      const y = walk.y + (walk.toY - walk.y) * p + 8 * Math.sin(Math.PI * p);
      figure(id, x, y, 1, p, true);
      if (elapsed < walk.duration + walk.dwell) continue;
      if (serving[1] === id || queues[1].slice(0, 7).includes(id)) {
        walks.delete(id);
      } else if (!queues[1].includes(id)) {
        // The exact trace can finish service before the illustrated walk
        // catches up. Show a kitchen stop and pickup walk without delaying it.
        walk.pickupAt = now;
      }
    }
    for (const [id, node] of figures) {
      if (!visible.has(id)) {
        node.remove();
        figures.delete(id);
      }
    }
    text("scene-status", `Web ${serving[0] === null ? "idle" : `serving #${serving[0] + 1}`} · ` +
      `Kitchen ${serving[1] === null ? "idle" : `serving #${serving[1] + 1}`}`);
  }

  function ticket(button, id) {
    button.type = "button";
    button.classList.toggle("ticket", id !== null);
    button.classList.toggle("warm", id !== null && id < data.warmup);
    button.setAttribute("aria-current", String(id !== null && id === selected));
    button.disabled = id === null;
    button.textContent = id === null ? "Idle" : `#${id + 1}`;
    button.onclick = id === null ? null : () => inspect(id);
    return button;
  }

  function inspect(id) {
    const [arr, ws, we, ds, de] = data.jobs[id];
    const route = ds < 0 ? "Direct exit" : "Via database";
    const cohort = id < data.warmup ? "Warm-up" : "Measured";
    const web = `Web wait ${ms(ws - arr)}, service ${ms(we - ws)}`;
    const db = ds < 0 ? "" : `; database wait ${ms(ds - we)}, service ${ms(de - ds)}`;
    selected = id;
    get("order").value = id + 1;
    text("detail", `#${id + 1} · ${cohort}. ${route}. Arrived at ${sec(arr)}. ${web}${db}. Total ${ms((ds < 0 ? we : de) - arr)}.`);
    document.querySelectorAll(".ticket").forEach((button) => {
      button.setAttribute("aria-current", String(button.textContent === `#${id + 1}`));
    });
  }

  function showQueue(node, ids) {
    const buttons = ids.slice(0, 10).map((id) => ticket(document.createElement("button"), id));
    if (ids.length === 0 || ids.length > 10) {
      const more = document.createElement("span");
      more.className = "empty";
      more.textContent = ids.length ? `+${ids.length - 10} more` : "No orders waiting";
      buttons.push(more);
    }
    node.replaceChildren(...buttons);
  }

  function drawHistory(time, history) {
    const start = Math.max(0, time - 12);
    let index = history.length - 1;
    while (index > 0 && history[index][0] > start) index--;
    const points = history.slice(index);
    const peak = points.reduce((max, [, web, db]) => Math.max(max, web, db), 1);
    const x = (t) => (280 * (Math.max(start, t) - start) / 12).toFixed(2);
    for (const [i, name] of ["web", "db"].entries()) {
      const y = (n) => (60 - 52 * n / peak).toFixed(2);
      const path = points.map(([t, ...q], n) => `${n ? "H" : "M"}${x(t)}${n ? "V" : " "}${y(q[i])}`);
      get(`${name}-path`).setAttribute("d", `${path.join(" ")} H${x(time)}`);
    }
    text("history-scale", `0–${peak} waiting`);
  }

  function render() {
    const { time, cursor, arrived, direct, via, queues, serving, measured, handoff, history } = replay.state;
    const { mean, web, db } = replay.metrics();
    const done = time >= data.t1;
    const warmup = time < data.t0;
    text("phase", done ? "Run complete" : warmup ? "Warm-up" : time >= lastArrival ? "Draining queues" : "Measuring");
    text("arrived", count(arrived));
    text("direct", count(direct));
    text("via", count(via));
    text("clock", sec(time));
    text("play", playing ? "Pause" : done ? "Play again" : "Play");
    text("sample", warmup ? "Waiting for the measured run." :
      `${count(measured)} of ${count(data.jobs.length - data.warmup)} measured orders completed`);
    text("mean", mean === null ? "—" : ms(mean));
    text("web-util", web === null ? "—" : percent(web));
    text("db-util", db === null ? "—" : percent(db));
    get("step").disabled = done;
    slider.value = time / data.t1;
    slider.setAttribute("aria-valuetext", sec(time));
    // A short visual pulse marks a transfer; it adds no travel time to the model.
    const pulse = Math.min(1, (time - handoff) / (0.26 * Math.max(0.5, speed)));
    get("handoff").style.setProperty("--travel", `${100 * pulse}%`);
    get("handoff").style.setProperty("--lit", playing && pulse < 1 ? 1 : 0);
    drawHistory(time, history);
    drawRoom(replay.state);

    stations.forEach(({ service, progress, count: waiting, queue }, i) => {
      const id = serving[i];
      const job = id === null ? null : data.jobs[id];
      const [begin, end] = job ? job.slice(i ? 3 : 1, i ? 5 : 3) : [0, 0];
      const fraction = !job ? 0 : reducedMotion.matches && playing ? 1 : (time - begin) / (end - begin);
      progress.style.transform = `scaleX(${fraction})`;
      if (cursor !== previousCursor || selected !== previousSelection) {
        if (service.textContent !== (id === null ? "Idle" : `#${id + 1}`) || !service.onclick && id !== null) {
          ticket(service, id);
        }
        waiting.textContent = count(queues[i].length);
        const key = queues[i].join(",");
        if (queue.dataset.key !== key) {
          showQueue(queue, queues[i]);
          queue.dataset.key = key;
        }
      }
    });

    if (cursor !== previousCursor) {
      const rows = replay.recent(5).map(([when, kind, id]) => {
        const row = document.createElement("li");
        const stamp = document.createElement("span");
        stamp.className = "event-time";
        stamp.textContent = sec(when);
        const tag = ticket(document.createElement("button"), id);
        tag.classList.add("event-order");
        const label = kind === WEB_END
          ? data.jobs[id][3] < 0 ? "Exited after web" : "Routed to database"
          : labels[kind];
        row.append(stamp, tag, label);
        return row;
      });
      if (!rows.length) {
        const row = document.createElement("li");
        row.textContent = "No events yet.";
        rows.push(row);
      }
      get("log").replaceChildren(...rows);
    }
    previousCursor = cursor;
    previousSelection = selected;
  }

  function pause() {
    playing = false;
    cancelAnimationFrame(frame);
    guests.getAnimations({ subtree: true }).forEach((animation) => animation.cancel());
  }

  function jump(time) {
    pause();
    replay.seek(time);
    render();
  }

  function tick(now) {
    replay.seek(anchorSim + Math.max(0, now - anchorWall) * speed / 1000);
    if (replay.state.time >= data.t1) pause();
    render();
    if (playing) frame = requestAnimationFrame(tick);
  }

  get("play").addEventListener("click", () => {
    if (playing) pause();
    else {
      if (replay.state.time >= data.t1) replay.seek(0);
      playing = true;
      anchorWall = performance.now();
      anchorSim = replay.state.time;
      frame = requestAnimationFrame(tick);
    }
    render();
  });
  get("step").addEventListener("click", () => {
    pause();
    replay.step();
    render();
  });
  get("start").addEventListener("click", () => jump(0));
  get("measure").addEventListener("click", () => jump(data.t0));
  get("end").addEventListener("click", () => jump(data.t1));
  get("show-cafe").addEventListener("click", () => showView(true));
  get("show-data").addEventListener("click", () => showView(false));
  slider.addEventListener("input", () => jump(Number(slider.value) * data.t1));
  get("speed").addEventListener("change", (event) => {
    if (playing) {
      const now = performance.now();
      replay.seek(anchorSim + (now - anchorWall) * speed / 1000);
      anchorSim = replay.state.time;
      anchorWall = now;
    }
    speed = Number(event.target.value);
    render();
  });
  get("inspect-form").addEventListener("submit", (event) => {
    event.preventDefault();
    inspect(get("order").valueAsNumber - 1);
  });
  render();
}

if (typeof module !== "undefined") module.exports = { createReplay };
if (typeof document !== "undefined") mountCafe(window.CAFE);
