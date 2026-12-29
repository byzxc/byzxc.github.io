import React, { useState } from "react";
import { buildMascotSheet, CHARACTER_COUNT, CELL } from "../lib/characters";

// The mascots as ordinary page elements, so they can live in set places, like
// a character in an illustrated scene, instead of flying over the text. Each
// one is a body and two hands cut from the drawn sheet; CSS makes it bob and
// wave, and a click makes it jump.

let sprites = null;

// cut the sheet into small pictures once: bodies, left hands, right hands, shadow
function getSprites() {
  if (sprites) return sprites;
  const sheet = buildMascotSheet(1);
  const cut = (col, row) => {
    const c = document.createElement("canvas");
    c.width = CELL;
    c.height = CELL;
    c.getContext("2d").drawImage(sheet.image, col * CELL, row * CELL, CELL, CELL, 0, 0, CELL, CELL);
    return c.toDataURL("image/png");
  };
  sprites = { body: [], left: [], right: [], shadow: cut(0, 3) };
  for (let i = 0; i < CHARACTER_COUNT; i += 1) {
    sprites.body.push(cut(i, 0));
    sprites.left.push(cut(i, 1));
    sprites.right.push(cut(i, 2));
  }
  return sprites;
}

export default function Mascot({ who = 0, size = 64, className = "", shadow = true, style }) {
  const [jumping, setJumping] = useState(false);
  let s = null;
  try {
    s = getSprites();
  } catch {
    s = null;
  }
  if (!s) return null;
  const n = who % CHARACTER_COUNT;

  const jump = () => {
    if (jumping) return;
    setJumping(true);
    window.setTimeout(() => setJumping(false), 900);
  };

  return (
    <span
      className={`mascot ${jumping ? "is-jumping" : ""} ${className}`}
      style={{ "--size": `${size}px`, "--delay": `${(n * 0.37) % 1.6}s`, ...style }}
      onClick={jump}
      aria-hidden="true"
    >
      {shadow && <img className="mascot__shadow" src={s.shadow} alt="" draggable="false" />}
      <span className="mascot__figure">
        <img className="mascot__hand mascot__hand--left" src={s.left[n]} alt="" draggable="false" />
        <img className="mascot__body" src={s.body[n]} alt="" draggable="false" />
        <img className="mascot__hand mascot__hand--right" src={s.right[n]} alt="" draggable="false" />
      </span>
    </span>
  );
}

// A little stage on the right of the hero where a few mascots fly back and
// forth over the open part of the 3D scene, at different depths.
export function MascotStage() {
  return (
    <div className="mascot-stage" aria-hidden="true">
      <div className="mascot-stage__lane mascot-stage__lane--far">
        <Mascot who={4} size={46} shadow={false} />
      </div>
      <div className="mascot-stage__lane mascot-stage__lane--mid">
        <Mascot who={1} size={64} shadow={false} />
      </div>
      <div className="mascot-stage__lane mascot-stage__lane--near">
        <Mascot who={0} size={88} shadow={false} />
      </div>
    </div>
  );
}
