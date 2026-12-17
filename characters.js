// Coordinates are in the two original illustrations' pixel spaces. The cutouts
// stay rigid. A pair of articulated legs connects each torso to its footsteps.
const ChristmasCast = (() => {
  const ink = "#21160e";
  const rad = Math.PI / 180;
  const { sin, cos, PI } = Math;
  const tau = 2 * PI;
  const mix = (a, b, t) => a + (b - a) * t;
  function smooth(t) {
    t = Math.max(0, Math.min(1, t));
    return t * t * (3 - 2 * t);
  }

  function surface(width, height) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    return canvas.getContext("2d");
  }

  // Cache tight, transparent pieces once. No image readback or canvas allocation
  // is needed during playback, including when the page runs from a local file.
  function cut(image, x, y, w, h, outline, pivotX, pivotY) {
    const layer = surface(w, h);
    layer.translate(-x, -y);
    layer.clip(new Path2D(outline));
    layer.drawImage(image, 0, 0);
    return (ctx, px = pivotX, py = pivotY, angle = 0, size = 1) => {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(angle * rad);
      ctx.scale(size, size);
      ctx.drawImage(layer.canvas, x - pivotX, y - pivotY);
      ctx.restore();
    };
  }

  function swatch(ctx, image, x, y, w, h) {
    const tile = surface(w, h);
    tile.drawImage(image, x, y, w, h, 0, 0, w, h);
    return ctx.createPattern(tile.canvas, "repeat");
  }

  function line(ctx, path, color, width) {
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke(path);
  }

  function oval(ctx, x, y, rx, ry, color) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, tau);
    ctx.fillStyle = color;
    ctx.fill();
  }

  // Each beat has a landing position, distance to swing, lift and toe angle.
  // The other foot holds its last point of contact through the entire step.
  const santaSteps = [
    [527, 108, 122, -52], [292, -27, 52, 24],
    [567, 29, 49, -17], [316, -20, 40, 20],
    [504, 42, 62, -22], [218, -52, 86, 39],
    [474, 67, 80, -29], [253, -26, 43, 19],
  ];
  const treeSteps = [
    [190, -24, 43, 14], [477, 43, 58, -31],
    [155, -61, 100, 57], [463, 20, 39, -20],
    [222, -22, 34, 17], [561, 35, 54, -29],
    [234, -41, 63, 33], [518, 27, 48, -22],
  ];
  const landing = (steps, beat) => {
    if (beat >= -2) return steps[(beat + 8) % 8][0];
    const dir = steps === santaSteps ? 1 : -1;
    const last = steps[6 + (beat & 1)][0];
    return last + dir * (beat + 2) * 147;
  };

  function step(steps, beat, phase, front) {
    const moving = (beat & 1) === (front ? 0 : 1);
    const index = moving ? beat : beat - 1;
    const end = landing(steps, index);
    if (!moving) return {x:end, lift:0, angle:0};
    const start = landing(steps, beat - 2);
    const [,swing,height,turn] = steps[(beat + 8) % 8];
    const t = smooth((phase - .04) / .89);
    const arc = sin(PI * t);
    const walkIn = beat < 0;
    const facing = steps === santaSteps ? 1 : -1;
    const angle = arc * (walkIn ? facing * (19 - 40 * t) : turn);
    // A toe pointing down travels farther than the ankle. Allow enough room
    // at toe-off to clear the ground, especially for Santa's long boots.
    const clearance = Math.max(0, facing * sin(angle * rad)) * (facing > 0 ? 158 : 109);
    return {
      x: mix(start, end, t) + arc * (walkIn ? 0 : swing),
      lift: Math.max(clearance, arc * (walkIn ? 58 : height)),
      angle,
    };
  }

  // Two equal bones, with the knee on the side the character faces. Keeping
  // the ankle fixed lets the knee absorb the weight when the torso settles.
  function leg(ctx, hipX, hipY, x, y, bone, width, direction, fabric) {
    const dx = x - hipX, dy = y - hipY;
    const distance = Math.max(1, Math.hypot(dx, dy));
    const slack = bone * bone - distance * distance / 4;
    // Soften the last few degrees of extension to avoid a snapping knee.
    const bend = direction * Math.sqrt((slack + Math.hypot(slack, 900)) / 2);
    const kneeX = (hipX + x) / 2 + bend * dy / distance;
    const kneeY = (hipY + y) / 2 - bend * dx / distance;
    const path = new Path2D();
    path.moveTo(hipX, hipY);
    path.lineTo(mix(hipX, kneeX, .63), mix(hipY, kneeY, .63));
    path.quadraticCurveTo(kneeX, kneeY, mix(kneeX, x, .37), mix(kneeY, y, .37));
    path.lineTo(x, y);
    if (fabric) line(ctx, path, ink, width + 20);
    line(ctx, path, fabric || ink, width);
  }

  function shadow(ctx, x, y, width, lift) {
    ctx.save();
    ctx.globalAlpha = .52 - .0029 * lift;
    oval(ctx, x, y - 1, width - .23 * lift, 14, "#d1a65c");
    ctx.restore();
  }

  function santa(ctx, image) {
    const coat = swatch(ctx, image, 116, 329, 51, 43);
    const head = cut(image, 43, 10, 540, 427, `
      M44 17 H535 L535 201 L577 217 L576 291 L560 312
      Q574 358 535 370 L512 396 L473 404 Q432 448 377 412
      Q339 408 332 385 Q275 386 282 339 L251 311 L209 274
      L191 210 L140 216 L44 196Z`, 385, 352);
    const jacket = cut(image, 136, 279, 530, 388, `
      M248 322 L363 317 L515 347 Q575 369 598 442 L599 485
      L646 493 L660 545 L638 561 C616 539 569 534 533 562
      C478 607 460 645 384 653 Q280 658 222 614 L139 571 L145 472
      L229 439 L227 415 L205 391Z`, 400, 548);
    const sleeve = cut(image, 32, 274, 281, 205, `
      M32 392 L84 294 L190 284 Q259 301 290 336
      L304 393 L269 427 Q225 418 185 402 L180 446 L138 465
      Q50 445 32 392Z`, 251, 356);
    const mitten = cut(image, 0, 381, 146, 151, `
      M0 391 L51 389 Q86 453 139 458 L143 519 L0 532Z`, 99, 428);
    const tray = cut(image, 534, 0, 360, 365, `
      M538 0 H894 V257 L751 298 L729 350 Q636 374 586 300
      L580 250 L611 225 L538 221Z`, 654, 289);
    const boot = cut(image, 544, 481, 277, 303, `
      M562 704 C563 651 593 597 629 575 Q639 569 648 571 L674 563 L690 484
      H814 V780 H610 L553 736Z`, 635, 651);

    const hem = new Path2D("M392 649 C482 644 536 493 632 563");
    function trouser(foot, front, dx, dy) {
      const scale = front ? 1 : .9;
      const y = (front ? 875 : 849) - 138 * scale - foot.lift;
      leg(ctx, (front ? 466 : 325) + dx, 551 + dy, foot.x, y,
        129, 125 * scale, 1, coat);
      boot(ctx, foot.x, y, 69 + foot.angle, scale);
    }

    return (beat, phase, time, enter, hello, rest) => {
      const fore = step(santaSteps, beat, phase, true);
      const back = step(santaSteps, beat, phase, false);
      const gait = sin(PI * (beat + phase));
      const dx = enter + 33 * sin(PI * (beat + phase) / 4 - .8) - 39 * gait + 23 * rest;
      const dy = 11 * cos(phase * tau - .95) + 6 + 11 * hello + 5 * rest * sin(time * PI);
      const sway = 2.5 * gait + 1.7 * sin(time * PI) + 5 * hello;
      shadow(ctx, back.x + 36, 849, 135, back.lift);
      shadow(ctx, fore.x + 40, 875, 146, fore.lift);
      trouser(back, false, dx, dy);
      trouser(fore, true, dx, dy);

      // The elbow flexes to keep the platter level as the shoulders turn.
      const wristX = 661 + enter + .54 * (dx - enter) + 9 * hello;
      const wristY = 298 + 6 * sin(time * tau - .45) - 22 * hello - 17 * rest;
      const arm = new Path2D();
      arm.moveTo(497 + dx, 347 + dy);
      arm.quadraticCurveTo(588 + dx, 418 + dy, wristX, wristY);
      line(ctx, arm, ink, 144);
      line(ctx, arm, coat, 123);
      tray(ctx, wristX, wristY, 1.25 * sin(tau * time - .7) - 3 * hello);

      ctx.save();
      ctx.translate(dx + 400, dy + 548);
      ctx.rotate(sway * rad);
      ctx.translate(-400, -548);
      // A shoulder cap fills the portion hidden by the beard in the print.
      oval(ctx, 311, 387, 81, 101, ink);
      oval(ctx, 315, 388, 75, 96, coat);
      jacket(ctx);
      line(ctx, hem, ink, 10);
      ctx.save();
      ctx.translate(251, 356);
      ctx.rotate((mix(17 * sin(time * tau - .68), -13, rest) - 9 + 16 * hello) * rad);
      ctx.translate(-251, -356);
      mitten(ctx, 99, 428, 8 * sin(time * tau - 1.1));
      sleeve(ctx);
      ctx.restore();
      const nod = 3 * sin(time * tau - .9) - 14 * hello - rest * (6 + 4 * sin(time * tau));
      head(ctx, 385, 352 + 4 * sin(time * 2 * tau - 1), -sway * .65 + nod);
      ctx.restore();
    };
  }

  function tree(ctx, image) {
    const foliage = cut(image, 77, 105, 583, 608, `
      M330 160 L413 163 L456 110 L485 134 L493 170 L563 185
      L580 257 L593 306 L532 337 L548 359 L545 396
      L583 431 L615 444 L580 500 L638 537 L584 583 L657 605 L655 661 L538 700
      L474 662 L453 681 L425 691 L362 711 L266 675 L268 622
      Q182 644 116 602 L113 572 L77 555 L77 456 L129 434 L130 389 L206 393
      L246 359 L258 344 L263 319 L228 286 L245 230 L310 234Z`, 385, 561);
    const star = cut(image, 376, 0, 194, 171, `
      M376 0 H567 V155 L501 163 L457 119 L389 152Z`, 465, 118);
    const wave = cut(image, 72, 86, 217, 202, `
      M72 86 H289 V220 L236 225 L236 263 Q195 286 147 269 L72 219Z`, 189, 249);
    const fist = cut(image, 600, 393, 166, 175, `
      M603 457 L641 420 Q664 398 713 401 L766 451 V564 H644 L603 511Z`, 669, 432);
    const shoeArt = cut(image, 403, 715, 248, 172, `
      M403 793 L493 793 L503 773 Q518 766 534 751 L536 741
      L536 720 L644 715 L651 887 H403Z`, 543, 762);
    function shoe(ctx, x, y, angle, size = 1) {
      // Complete the cuff where the printed leg used to meet the red shoe.
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle * rad);
      ctx.scale(size, size);
      oval(ctx, 0, 5, 39, 41, ink);
      oval(ctx, 0, 5, 30, 31, "#ea4320");
      shoeArt(ctx, 0, 0);
      ctx.restore();
    }
    const green = swatch(ctx, image, 284, 277, 22, 22);
    function blink(amount, x, y) {
      if (amount <= 0) return;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(.41);
      const lid = new Path2D("M-32 16 Q-39 -67 4 -59 Q34 -54 33 -22 L49 -42 Q44 -23 33 -15 Q33 36 13 56 L-10 55 Q-25 50 -32 16Z");
      ctx.clip(lid);
      const lineY = mix(-67, 58, amount);
      const shade = new Path2D();
      shade.moveTo(-60, -69);
      shade.lineTo(60, -69);
      shade.lineTo(60, lineY);
      shade.quadraticCurveTo(0, lineY - 28, -60, lineY);
      ctx.fillStyle = green;
      ctx.fill(shade);
      ctx.restore();
      if (amount > .86) {
        const closed = new Path2D();
        closed.moveTo(x - 28, y + 12);
        closed.quadraticCurveTo(x, y - 25, x + 23, y + 20);
        line(ctx, closed, ink, 10);
      }
    }

    return (beat, phase, time, enter, hello, rest, reaction) => {
      const fore = step(treeSteps, beat, phase, true);
      const back = step(treeSteps, beat, phase, false);
      const shift = sin(PI * (beat + phase));
      const dx = enter + 49 * shift - 29 * sin(PI * (beat + phase) / 4) - 17 * rest;
      const dy = 12 * cos(phase * tau - .75) + 9 * hello + 5 * rest * sin(time * PI);
      const lean = -4.3 * shift + 2 * cos(PI * time) - 5 * hello - 3 * rest;
      shadow(ctx, back.x - 17, 863, 119, back.lift);
      shadow(ctx, fore.x - 18, 888, 126, fore.lift);

      const ankleY = 863 - 115 - back.lift;
      shoe(ctx, back.x, ankleY, back.angle, .92);
      leg(ctx, 463 + dx, 581 + dy, back.x, ankleY, 117, 43, -1);
      const toeY = 888 - 125 - fore.lift;
      shoe(ctx, fore.x, toeY, fore.angle);
      leg(ctx, 306 + dx, 566 + dy, fore.x, toeY, 145, 45, -1);

      // Raise the open hand for a wave and let the wrist lead the return.
      const greeting = .5 - .5 * cos(PI * (beat + phase) / 4);
      const intensity = Math.min(1, greeting + hello + rest);
      const wavePhase = time * tau * 1.5;
      const handX = 161 + enter + .45 * (dx - enter) + 31 * sin(wavePhase - .38) * intensity;
      const handY = 309 - 67 * intensity + 8 * sin(time * tau);
      const arm = new Path2D();
      arm.moveTo(281 + dx, 394 + dy);
      arm.quadraticCurveTo(handX - 26, 430 + 10 * shift, handX, handY);
      line(ctx, arm, ink, 39);
      wave(ctx, handX, handY, -14 + 26 * sin(wavePhase) * intensity + 4 * shift);

      const otherX = 664 + enter + .8 * (dx - enter) - 11 * shift;
      const otherY = 441 - mix(37 * sin(time * tau + .3), -48, rest);
      const other = new Path2D();
      other.moveTo(512 + dx, 399 + dy);
      other.quadraticCurveTo(639 + dx, 300 + 28 * shift, otherX, otherY);
      line(ctx, other, ink, 43);
      fist(ctx, otherX, otherY, -16 * cos(time * tau) - 5);
      ctx.save();
      ctx.translate(385 + dx, 561 + dy);
      ctx.rotate(lean * rad);
      ctx.translate(-385, -561);
      foliage(ctx);
      star(ctx, 465, 118, 7 * sin(time * tau - .94) + 5 * hello);
      const amount = Math.max(0, 1 - Math.abs(time - 1.32) * 8, 1 - Math.abs(time - 4.27) * 10);
      const wink = smooth(reaction / .1) * (1 - smooth((reaction - .3) / .15));
      blink(Math.max(amount, wink), 342, 303);
      blink(amount, 416, 331);
      ctx.restore();
    };
  }

  function create(button) {
    const img = button.querySelector("img");
    const isSanta = button.parentElement.classList.contains("santa");
    const width = img.naturalWidth;
    const height = img.naturalHeight;
    const ctx = surface(1, 1);
    const draw = (isSanta ? santa : tree)(ctx, img);
    const canvas = ctx.canvas;
    canvas.setAttribute("aria-hidden", "true");
    button.append(canvas);
    function resize() {
      const scale = Math.min(1, (button.clientWidth * Math.max(2, devicePixelRatio)) / width);
      canvas.width = Math.ceil(width * scale * 1.32);
      canvas.height = Math.ceil(height * scale * 1.32);
      ctx.setTransform(scale, 0, 0, scale, width * .16 * scale, height * .16 * scale);
      ctx.imageSmoothingQuality = "high";
    }
    resize();
    return {
      resize,
      // Walk in, take eight steps, then spend two seconds greeting the guests.
      pose(seconds, reaction = Infinity) {
        const time = (seconds - 1 - (isSanta ? 0 : .115)) % 6;
        const pos = Math.min(8, Math.max(-2, time * 2));
        const beat = Math.floor(pos);
        const phase = pos - beat;
        const enter = 147 * Math.min(pos, 0) * (isSanta ? 1 : -1);
        const hello = smooth(reaction / .25) * (1 - smooth((reaction - .52) / .55));
        const rest = smooth((time - 3.8) / .55) * (1 - smooth((time - 5.52) / .48));
        ctx.clearRect(-.16 * width, -.16 * height, width * 1.33, height * 1.33);
        // Keep the drawing surface tight during the entrance without clipping
        // the trailing hand at the edge of the canvas.
        if (enter || canvas.style.translate) {
          canvas.style.translate = enter ? (enter * 100 / (width * 1.32)) + "%" : "";
        }
        ctx.save();
        ctx.translate(-enter, 0);
        draw(beat, phase, time, enter, hello, rest, reaction);
        ctx.restore();
      }
    };
  }

  async function start() {
    const buttons = [...document.querySelectorAll(".mascot")];
    await Promise.all(buttons.map(btn => btn.querySelector("img").decode()));
    const actors = buttons.map(create);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const tapped = [-Infinity, -Infinity];
    const origin = performance.now();
    let visible = true, request;
    function frame(now) {
      actors.forEach((actor, i) => actor.pose((now - origin) / 1000, (now - tapped[i]) / 1000));
      request = requestAnimationFrame(frame);
    }
    function sync() {
      cancelAnimationFrame(request);
      if (visible && !document.hidden && !reduced.matches) frame(performance.now());
    }
    buttons.forEach((button, i) => {
      button.addEventListener("click", () => { tapped[i] = performance.now(); });
    });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        sync();
      }).observe(document.querySelector(".cover"));
    }
    addEventListener("resize", () => actors.forEach(actor => actor.resize()));
    document.addEventListener("visibilitychange", sync);
    reduced.addEventListener("change", sync);
    sync();
    document.querySelector(".friends").classList.add("animated");
  }
  return {create, start};
})();

ChristmasCast.start();
