"use client";

import { useEffect, useRef } from "react";

const gridSide = 32;
const maxRenderPixels = 1_600_000;
const waveSpeed = 0.55;

const vertexSource = `#version 300 es
  precision highp float;

  uniform float aspect;
  uniform float time;
  uniform vec3 pointer;
  out vec4 surface;

  const int GRID_SIDE = ${gridSide};
  const float FOCAL_LENGTH = 2.15;
  const vec3 CAMERA = vec3(7.5, 7.5, 13.0);
  const vec3 UP = vec3(0.0, 1.0, 0.0);
  const vec3 CORNERS[8] = vec3[8](
    vec3(-0.5, 0.0, -0.5), vec3(0.5, 0.0, -0.5), vec3(0.5, 1.0, -0.5), vec3(-0.5, 1.0, -0.5),
    vec3(-0.5, 0.0, 0.5), vec3(0.5, 0.0, 0.5), vec3(0.5, 1.0, 0.5), vec3(-0.5, 1.0, 0.5)
  );
  const int TRIANGLES[36] = int[36](
    0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 4, 7, 0, 7, 3,
    1, 2, 6, 1, 6, 5, 3, 7, 6, 3, 6, 2, 0, 1, 5, 0, 5, 4
  );
  const float FACE_LIGHT[6] = float[6](0.53, 0.71, 0.49, 0.81, 1.0, 0.34);

  void main() {
    vec3 back = normalize(CAMERA);
    vec3 right = normalize(cross(UP, back));
    vec3 up = cross(back, right);
    vec2 cell = vec2(gl_InstanceID % GRID_SIDE, gl_InstanceID / GRID_SIDE) - float(GRID_SIDE - 1) * 0.5;

    float wave = dot(cell, vec2(0.38, 0.53)) - time * 1.45;
    float crest = pow(0.5 + 0.5 * cos(wave), 7.0);
    crest *= 0.7 + 0.3 * cos(cell.x * 0.41 - cell.y * 0.16 + time * 0.45);

    vec3 ray = -back + (right * pointer.x * aspect + up * pointer.y) / FOCAL_LENGTH;
    vec2 origin = (CAMERA + ray * (-CAMERA.y / min(ray.y, -0.01))).xz;
    float radius = length(cell - origin);
    float ripple = pointer.z * exp(-radius * 0.30) * (0.5 + 0.5 * cos(radius * 2.4 - time * 4.0));
    crest = min(crest + ripple * 0.45, 1.0);

    vec3 corner = CORNERS[TRIANGLES[gl_VertexID]];
    float height = 0.44 + crest * 0.66;
    vec3 world = vec3(cell.x + corner.x * 0.86, corner.y * height - 0.54, cell.y + corner.z * 0.86);
    vec3 rayToCorner = world - CAMERA;
    vec3 view = vec3(dot(right, rayToCorner), dot(up, rayToCorner), dot(back, rayToCorner));
    gl_Position = vec4(view.x * FOCAL_LENGTH / aspect, view.y * FOCAL_LENGTH, -1.002 * view.z - 0.20, -view.z);

    float warm = smoothstep(-1.5, 12.0, cell.x + cell.y * 0.25);
    vec3 resting = mix(vec3(0.135, 0.096, 0.21), vec3(0.20, 0.103, 0.19), warm);
    vec3 lit = mix(vec3(0.60, 0.33, 0.85), vec3(0.93, 0.47, 0.45), warm);
    float edge = 1.0 - smoothstep(10.0, 15.5, max(abs(cell.x), abs(cell.y)));
    float distanceFade = 1.0 - smoothstep(13.0, 31.0, -view.z);
    surface = vec4(mix(resting, lit, crest) * FACE_LIGHT[gl_VertexID / 6], edge * distanceFade);
  }
`;

const fragmentSource = `#version 300 es
  precision highp float;

  in vec4 surface;
  out vec4 color;

  void main() {
    color = surface;
  }
`;

function compileShader(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;

  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;

  gl.deleteShader(shader);
  return null;
}

function createProgram(gl: WebGL2RenderingContext) {
  const vertex = compileShader(gl, gl.VERTEX_SHADER, vertexSource);
  const fragment = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource);
  const program = vertex && fragment ? gl.createProgram() : null;
  if (program && vertex && fragment) {
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
  }
  if (vertex) gl.deleteShader(vertex);
  if (fragment) gl.deleteShader(fragment);
  if (!program || gl.getProgramParameter(program, gl.LINK_STATUS)) return program;

  gl.deleteProgram(program);
  return null;
}

export function HeroCubeField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = canvasRef.current;
    const hero = element?.closest<HTMLElement>(".landing-hero");
    if (!element || !hero) return;
    const canvas = element;

    const context = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: false, powerPreference: "low-power" });
    if (!context) return;
    const gl = context;
    const program = createProgram(gl);
    if (!program) return;

    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    const aspectUniform = gl.getUniformLocation(program, "aspect");
    const timeUniform = gl.getUniformLocation(program, "time");
    const pointerUniform = gl.getUniformLocation(program, "pointer");

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let intersects = false;
    let contextLost = false;
    let frame = 0;
    let lastDraw = 0;
    let elapsedSeconds = 0;
    let width = 0;
    let height = 0;
    let pointerX = 0;
    let pointerY = 0;
    let targetX = 0;
    let targetY = 0;
    let pointerInside = false;
    let pointerStrength = 0;

    function schedule() {
      if (!frame && intersects && !document.hidden && !contextLost) frame = requestAnimationFrame(render);
    }

    function pause() {
      cancelAnimationFrame(frame);
      frame = 0;
      lastDraw = 0;
    }

    function render(now: number) {
      frame = 0;
      if (!width || !height) return;
      if (!lastDraw || now - lastDraw >= 31 || reducedMotion.matches) {
        const scale = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(maxRenderPixels / (width * height)));
        const renderWidth = Math.max(1, Math.round(width * scale));
        const renderHeight = Math.max(1, Math.round(height * scale));
        if (canvas.width !== renderWidth || canvas.height !== renderHeight) {
          canvas.width = renderWidth;
          canvas.height = renderHeight;
          gl.viewport(0, 0, renderWidth, renderHeight);
        }

        if (lastDraw) elapsedSeconds += Math.min(now - lastDraw, 60) * waveSpeed / 1000;
        lastDraw = now;
        pointerX += (targetX - pointerX) * 0.14;
        pointerY += (targetY - pointerY) * 0.14;
        pointerStrength += ((pointerInside ? 1 : 0) - pointerStrength) * 0.14;
        gl.uniform1f(aspectUniform, width / height);
        gl.uniform1f(timeUniform, reducedMotion.matches ? 0 : elapsedSeconds);
        gl.uniform3f(pointerUniform, pointerX, pointerY, reducedMotion.matches ? 0 : pointerStrength);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, gridSide * gridSide);
        if (!canvas.hasAttribute("data-rendered")) canvas.dataset.rendered = "";
      }
      if (!reducedMotion.matches) schedule();
    }

    function setVisibility() {
      if (intersects && !document.hidden) schedule();
      else pause();
    }

    function onContextLost() {
      contextLost = true;
      delete canvas.dataset.rendered;
      pause();
    }

    function onPointerMove(event: PointerEvent) {
      if (event.pointerType === "touch" || reducedMotion.matches) return;
      const bounds = canvas.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      targetX = (event.clientX - bounds.left) / bounds.width * 2 - 1;
      targetY = 1 - (event.clientY - bounds.top) / bounds.height * 2;
      pointerInside = Math.abs(targetX) <= 1 && Math.abs(targetY) <= 1;
    }

    function onPointerLeave() {
      pointerInside = false;
    }

    const intersectionObserver = new IntersectionObserver(([entry]) => {
      intersects = entry.isIntersecting;
      setVisibility();
    });
    const resizeObserver = new ResizeObserver(([entry]) => {
      width = entry.contentRect.width;
      height = entry.contentRect.height;
      schedule();
    });
    intersectionObserver.observe(hero);
    resizeObserver.observe(canvas);
    document.addEventListener("visibilitychange", setVisibility);
    reducedMotion.addEventListener("change", schedule);
    canvas.addEventListener("webglcontextlost", onContextLost);
    hero.addEventListener("pointermove", onPointerMove, { passive: true });
    hero.addEventListener("pointerleave", onPointerLeave);

    return () => {
      pause();
      intersectionObserver.disconnect();
      resizeObserver.disconnect();
      document.removeEventListener("visibilitychange", setVisibility);
      reducedMotion.removeEventListener("change", schedule);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      hero.removeEventListener("pointermove", onPointerMove);
      hero.removeEventListener("pointerleave", onPointerLeave);
      delete canvas.dataset.rendered;
      gl.deleteProgram(program);
    };
  }, []);

  return (
    <div className="hero-art" aria-hidden="true">
      <canvas className="hero-cube-field" ref={canvasRef} />
    </div>
  );
}
