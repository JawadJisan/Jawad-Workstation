import type { Look } from "@/content/portrait";

import { type Point, runStage, type Scene } from "../stage";
import { themeColor } from "../theme";
import { growFigure } from "./figure";
import { Pose } from "./pose";
import { FRAGMENT, KIND, VERTEX } from "./shaders";

/** How long the cells take from one look to the next, in milliseconds. */
const CHANGE = 900;

type Pictures = { look: Look; photo: WebGLTexture; relief: WebGLTexture };
type Shape = {
  kind: number;
  mode: number;
  count: number;
  points: WebGLVertexArrayObject;
};

/**
 * Starts the figure in a canvas. The looks are real photos: at rest the visitor
 * sees one of them, and as soon as the cursor moves it opens into cells that can
 * turn. Returns the function that ends it, or undefined without WebGL 2.
 */
export async function runFigure(
  canvas: HTMLCanvasElement,
  looks: readonly Look[],
  chosen: () => string,
): Promise<(() => void) | undefined> {
  const gl = canvas.getContext("webgl2");
  if (!gl) return;
  const first = looks.find(({ id }) => id === chosen()) ?? looks[0];
  const figure = new FigureScene(gl, looks, chosen, await load(gl, first));
  const stop = runStage(canvas, figure);
  return () => {
    stop();
    figure.end();
  };
}

class FigureScene implements Scene {
  private readonly canvas: HTMLCanvasElement;
  private readonly program: WebGLProgram;
  private readonly shapes: Shape[];
  private readonly places = new Map<string, WebGLUniformLocation | null>();
  private readonly buffers: WebGLBuffer[] = [];
  /** Looks that are on their way or here, and those that are here. */
  private readonly asked = new Set<string>();
  private readonly ready = new Map<string, Pictures>();
  private readonly pose = new Pose();
  /** Phones have no cursor. There the head turns while the page scrolls. */
  private readonly touch = matchMedia("(hover: none)").matches;
  private cursor: Point | null = null;
  /** Of the canvas, in its own pixels. */
  private side = 1;
  private from: Pictures;
  private to: Pictures;
  private change = 1;
  private ended = false;

  constructor(
    private readonly gl: WebGL2RenderingContext,
    private readonly looks: readonly Look[],
    private readonly chosen: () => string,
    first: Pictures,
  ) {
    this.canvas = gl.canvas as HTMLCanvasElement;
    this.from = this.to = first;
    this.asked.add(first.look.id);
    this.ready.set(first.look.id, first);
    this.program = link(gl);
    const figure = growFigure(20270112);
    const shape = (kind: number, mode: number, points: Float32Array) => ({
      kind,
      mode,
      count: points.length / 3,
      points: this.upload(points),
    });
    this.shapes = [
      shape(KIND.farLink, gl.LINES, figure.farLinks),
      shape(KIND.farNode, gl.POINTS, figure.farNodes),
      shape(KIND.cell, gl.POINTS, figure.cells),
      shape(KIND.link, gl.LINES, figure.links),
      shape(KIND.node, gl.POINTS, figure.nodes),
    ];
    gl.useProgram(this.program);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    ["photoA", "photoB", "reliefA", "reliefB"].forEach((name, unit) =>
      gl.uniform1i(this.at(name), unit),
    );
    gl.uniform3fv(this.at("ink"), rgb("on-signal"));
    gl.uniform3fv(this.at("light"), rgb("signal"));
    // The other looks are needed as soon as the cursor touches the face.
    for (const { id } of looks) this.fetch(id);
  }

  private upload(points: Float32Array): WebGLVertexArrayObject {
    const { gl } = this;
    const list = gl.createVertexArray()!;
    const buffer = gl.createBuffer()!;
    this.buffers.push(buffer);
    gl.bindVertexArray(list);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    return list;
  }

  /** Where a uniform is. Asked once per name, because asking is slow. */
  private at(name: string): WebGLUniformLocation | null {
    let place = this.places.get(name);
    if (place === undefined) {
      place = this.gl.getUniformLocation(this.program, name);
      this.places.set(name, place);
    }
    return place;
  }

  private fetch(id: string) {
    const look = this.looks.find((one) => one.id === id);
    if (!look || this.asked.has(id)) return;
    this.asked.add(id);
    load(this.gl, look).then(
      (pictures) => {
        if (this.ended) this.drop(pictures);
        else this.ready.set(id, pictures);
      },
      // The figure keeps the look it has.
      () => {},
    );
  }

  resize(width: number, height: number, scale: number) {
    this.side = width * scale;
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
  }

  hover(point: Point | null) {
    const { clientWidth, clientHeight } = this.canvas;
    this.cursor = point && {
      x: point.x / clientWidth,
      y: point.y / clientHeight,
    };
  }

  draw(elapsed: number) {
    const { canvas, gl, pose } = this;
    const { top, height } = canvas.getBoundingClientRect();
    // From 0, when the figure enters the screen, to 1, when it is well inside.
    const way = 1 - top / window.innerHeight;
    const arrived = Math.min(1, Math.max(0, (way - 0.1) / 0.6));
    const middle = (top + height / 2) / window.innerHeight - 0.5;
    pose.update(
      elapsed,
      this.touch ? { x: 0.5 - middle * 0.9, y: 0.4 } : this.cursor,
    );
    this.changeLook(elapsed);

    const { from, to } = this;
    [from.photo, to.photo, from.relief, to.relief].forEach((picture, unit) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, picture);
    });
    // It arrives as cells and only then becomes the photo.
    const solid = pose.solid * Math.max(0, (arrived - 0.8) / 0.2);
    // The fibres are brightest at the cursor. Without one they stay dim.
    const cursor = this.cursor ?? { x: -1, y: -1 };
    gl.uniform1f(this.at("size"), this.side);
    gl.uniform1f(this.at("change"), this.change);
    gl.uniform1f(this.at("solid"), solid);
    gl.uniform1f(this.at("scatter"), (1 - arrived) ** 2 * 0.5);
    gl.uniform2f(this.at("turn"), pose.yaw, pose.pitch);
    gl.uniform2f(this.at("gaze"), pose.gaze.x, pose.gaze.y);
    gl.uniform2f(this.at("cursor"), cursor.x, cursor.y);
    gl.uniform4f(this.at("eyesA"), ...from.look.leftEye, ...from.look.rightEye);
    gl.uniform4f(this.at("eyesB"), ...to.look.leftEye, ...to.look.rightEye);
    gl.uniform2f(
      this.at("glasses"),
      Number(from.look.glasses),
      Number(to.look.glasses),
    );

    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    for (const { kind, mode, count, points } of this.shapes) {
      gl.uniform1i(this.at("kind"), kind);
      gl.bindVertexArray(points);
      gl.drawArrays(mode, 0, count);
    }
    // What the figure does right now. The tests read it.
    canvas.dataset.look = to.look.id;
    canvas.dataset.shows = solid > 0.98 ? "photo" : "cells";
    canvas.dataset.turn = pose.yaw.toFixed(2);
  }

  private changeLook(elapsed: number) {
    this.change = Math.min(1, this.change + elapsed / CHANGE);
    // One change at a time: the next one waits until the cells have arrived.
    if (this.change < 1) return;
    this.from = this.to;
    const chosen = this.chosen();
    // A page that scrolls under a finger doesn't point at anything.
    const wanted = this.touch ? chosen : this.pose.look(chosen);
    const next = this.ready.get(wanted);
    if (!next || next === this.to) return;
    this.to = next;
    this.change = 0;
  }

  private drop({ photo, relief }: Pictures) {
    this.gl.deleteTexture(photo);
    this.gl.deleteTexture(relief);
  }

  end() {
    const { gl } = this;
    this.ended = true;
    for (const pictures of this.ready.values()) this.drop(pictures);
    for (const { points } of this.shapes) gl.deleteVertexArray(points);
    for (const buffer of this.buffers) gl.deleteBuffer(buffer);
    gl.deleteProgram(this.program);
  }
}

async function load(gl: WebGL2RenderingContext, look: Look): Promise<Pictures> {
  const [photo, relief] = await Promise.all(
    [look.photo, look.relief].map(async (source) => {
      const image = new Image();
      image.src = source;
      await image.decode();
      return image;
    }),
  );
  return { look, photo: texture(gl, photo), relief: texture(gl, relief) };
}

function texture(gl: WebGL2RenderingContext, image: HTMLImageElement) {
  const { TEXTURE_2D, RGBA, UNSIGNED_BYTE } = gl;
  const result = gl.createTexture()!;
  // Not on a unit that is being drawn from.
  gl.activeTexture(gl.TEXTURE0 + 4);
  gl.bindTexture(TEXTURE_2D, result);
  gl.texImage2D(TEXTURE_2D, 0, RGBA, RGBA, UNSIGNED_BYTE, image);
  // Smaller versions: one cell stands for many pixels of the photo.
  gl.generateMipmap(TEXTURE_2D);
  const smooth = gl.LINEAR_MIPMAP_LINEAR;
  gl.texParameteri(TEXTURE_2D, gl.TEXTURE_MIN_FILTER, smooth);
  gl.texParameteri(TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return result;
}

function link(gl: WebGL2RenderingContext): WebGLProgram {
  const program = gl.createProgram()!;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      throw new Error(gl.getShaderInfoLog(shader) ?? "The shader is broken.");
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw new Error(gl.getProgramInfoLog(program) ?? "The shaders don't fit.");
  return program;
}

/** A theme color as three numbers from 0 to 1. The tokens are written as #rrggbb. */
function rgb(name: string): number[] {
  const value = parseInt(themeColor(name).slice(1), 16);
  return [value >> 16, (value >> 8) & 255, value & 255].map(
    (channel) => channel / 255,
  );
}
