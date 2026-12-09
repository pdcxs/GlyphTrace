import { useCallback, useEffect, useRef, useState } from "react";
import { ActionIcon, Group, Text, Tooltip } from "@mantine/core";
import {
  IconArrowBackUp,
  IconEraser,
  IconPencil,
  IconSparkles,
} from "@tabler/icons-react";

interface WritingPadProps {
  word: string;
  showAnswer: boolean;
  resetKey: string;
}

interface Point {
  x: number;
  y: number;
}

type Stroke = Point[];

const INK_COLOR = "#253730";
const INK_WIDTH = 6.4;

function drawStroke(context: CanvasRenderingContext2D, stroke: Stroke): void {
  if (stroke.length === 0) return;

  context.strokeStyle = INK_COLOR;
  context.fillStyle = INK_COLOR;
  context.lineWidth = INK_WIDTH;
  context.lineCap = "round";
  context.lineJoin = "round";

  if (stroke.length === 1) {
    context.beginPath();
    context.arc(stroke[0].x, stroke[0].y, INK_WIDTH / 2, 0, Math.PI * 2);
    context.fill();
    return;
  }

  context.beginPath();
  context.moveTo(stroke[0].x, stroke[0].y);

  for (let index = 1; index < stroke.length - 1; index += 1) {
    const point = stroke[index];
    const next = stroke[index + 1];
    const middleX = (point.x + next.x) / 2;
    const middleY = (point.y + next.y) / 2;
    context.quadraticCurveTo(point.x, point.y, middleX, middleY);
  }

  const last = stroke[stroke.length - 1];
  context.lineTo(last.x, last.y);
  context.stroke();
}

export function WritingPad({ word, showAnswer, resetKey }: WritingPadProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const strokesRef = useRef<Stroke[]>([]);
  const activeStrokeRef = useRef<Stroke | null>(null);
  const sizeRef = useRef({ width: 0, height: 0 });
  const [hasInk, setHasInk] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;

    context.clearRect(0, 0, sizeRef.current.width, sizeRef.current.height);
    for (const stroke of strokesRef.current) {
      drawStroke(context, stroke);
    }
    if (activeStrokeRef.current) {
      drawStroke(context, activeStrokeRef.current);
    }
  }, []);

  const resizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const ratio = Math.min(window.devicePixelRatio || 1, 2.5);
    const pixelWidth = Math.round(rect.width * ratio);
    const pixelHeight = Math.round(rect.height * ratio);

    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }

    sizeRef.current = { width: rect.width, height: rect.height };
    const context = canvas.getContext("2d");
    if (context) {
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.lineCap = "round";
      context.lineJoin = "round";
    }
    redraw();
  }, [redraw]);

  useEffect(() => {
    resizeCanvas();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const observer = new ResizeObserver(resizeCanvas);
    observer.observe(canvas);
    window.addEventListener("resize", resizeCanvas);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", resizeCanvas);
    };
  }, [resizeCanvas]);

  useEffect(() => {
    strokesRef.current = [];
    activeStrokeRef.current = null;
    setHasInk(false);
    setIsDrawing(false);
    redraw();
  }, [resetKey, redraw]);

  const toPoint = (event: React.PointerEvent<HTMLCanvasElement>): Point => {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const point = toPoint(event);
    activeStrokeRef.current = [point];
    setIsDrawing(true);
    setHasInk(true);
    redraw();
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const activeStroke = activeStrokeRef.current;
    if (!activeStroke) return;
    event.preventDefault();
    const point = toPoint(event);
    const previous = activeStroke[activeStroke.length - 1];
    if (Math.hypot(point.x - previous.x, point.y - previous.y) < 1.1) return;
    activeStroke.push(point);
    redraw();
  };

  const finishStroke = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const activeStroke = activeStrokeRef.current;
    if (!activeStroke) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    strokesRef.current.push(activeStroke);
    activeStrokeRef.current = null;
    setIsDrawing(false);
    redraw();
  };

  const handleUndo = () => {
    if (activeStrokeRef.current) {
      activeStrokeRef.current = null;
    } else {
      strokesRef.current.pop();
    }
    const nextHasInk = strokesRef.current.length > 0;
    setHasInk(nextHasInk);
    setIsDrawing(false);
    redraw();
  };

  const handleClear = () => {
    strokesRef.current = [];
    activeStrokeRef.current = null;
    setHasInk(false);
    setIsDrawing(false);
    redraw();
  };

  const characters = Array.from(word);

  return (
    <div className="pad-frame">
      <div className="pad-head">
        <Group gap={7}>
          <IconPencil size={15} stroke={1.8} />
          <Text className="pad-title">田字格</Text>
          <span className="pad-divider" />
          <Text className="pad-hint">用鼠标或触控笔书写</Text>
        </Group>
        <Group gap={4}>
          <Tooltip label="撤销一笔" withArrow>
            <ActionIcon
              variant="subtle"
              color="ink"
              size="sm"
              aria-label="撤销一笔"
              onClick={handleUndo}
              disabled={!hasInk}
            >
              <IconArrowBackUp size={17} stroke={1.8} />
            </ActionIcon>
          </Tooltip>
          <Tooltip label="清空重写" withArrow>
            <ActionIcon
              variant="subtle"
              color="ink"
              size="sm"
              aria-label="清空重写"
              onClick={handleClear}
              disabled={!hasInk}
            >
              <IconEraser size={17} stroke={1.8} />
            </ActionIcon>
          </Tooltip>
        </Group>
      </div>

      <div
        className="pad-grid"
        data-cells={characters.length}
        style={{ "--cell-count": characters.length } as React.CSSProperties}
      >
        {characters.map((character, index) => (
          <div className="pad-cell" key={`${character}-${index}`}>
            <span className="pad-guide vertical" />
            <span className="pad-guide horizontal" />
            <span className="pad-guide diagonal one" />
            <span className="pad-guide diagonal two" />
            {showAnswer ? (
              <span className="pad-ghost" aria-hidden="true">
                {character}
              </span>
            ) : null}
          </div>
        ))}
        <canvas
          ref={canvasRef}
          className={`pad-canvas${isDrawing ? " is-drawing" : ""}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
          onContextMenu={(event) => event.preventDefault()}
          aria-label="手写区域"
        />
      </div>

      <div className="pad-foot">
        <span className={`ink-indicator${hasInk ? " has-ink" : ""}`}>
          <span className="ink-dot" />
          {hasInk ? "笔迹已落在纸上" : "在这里写下你的答案"}
        </span>
        <span className="pad-privacy">
          <IconSparkles size={13} stroke={1.7} />
          仅在本机，不上传
        </span>
      </div>
    </div>
  );
}
