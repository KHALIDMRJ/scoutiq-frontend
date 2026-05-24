"use client";

import * as React from "react";

export type FootballPitchOrientation = "horizontal" | "vertical";

export interface FootballPitchProps extends React.SVGAttributes<SVGSVGElement> {
  orientation?: FootballPitchOrientation;
  showGrid?: boolean;
  children?: React.ReactNode;
}

const PITCH_LENGTH_M = 105;
const PITCH_WIDTH_M = 68;
const VIEW_W = 800;
const VIEW_H = 520;
const SCALE_X = VIEW_W / PITCH_LENGTH_M;
const SCALE_Y = VIEW_H / PITCH_WIDTH_M;

const mx = (m: number) => m * SCALE_X;
const my = (m: number) => m * SCALE_Y;

const PITCH_GREEN = "#0a3d1f";
const LINE_COLOR = "rgba(255, 255, 255, 0.6)";
const GRID_COLOR = "rgba(0, 229, 160, 0.18)";

const CENTER_X = mx(PITCH_LENGTH_M / 2);
const CENTER_Y = my(PITCH_WIDTH_M / 2);
const CENTER_CIRCLE_R = mx(9.15);

const PEN_AREA_DEPTH = mx(16.5);
const PEN_AREA_HALF = my(40.32 / 2);
const GOAL_AREA_DEPTH = mx(5.5);
const GOAL_AREA_HALF = my(18.32 / 2);

const PEN_SPOT_X = mx(11);
const PEN_ARC_R = mx(9.15);
const CORNER_R = mx(1);
const GOAL_DEPTH = mx(2);
const GOAL_HALF = my(7.32 / 2);

const GRID_COLS = 12;
const GRID_ROWS = 8;
const CELL_W = VIEW_W / GRID_COLS;
const CELL_H = VIEW_H / GRID_ROWS;

function PitchMarkings() {
  return (
    <g
      fill="none"
      stroke={LINE_COLOR}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      vectorEffect="non-scaling-stroke"
    >
      <rect x={0} y={0} width={VIEW_W} height={VIEW_H} />

      <line x1={CENTER_X} y1={0} x2={CENTER_X} y2={VIEW_H} />

      <circle cx={CENTER_X} cy={CENTER_Y} r={CENTER_CIRCLE_R} />
      <circle cx={CENTER_X} cy={CENTER_Y} r={2} fill={LINE_COLOR} stroke="none" />

      <rect
        x={0}
        y={CENTER_Y - PEN_AREA_HALF}
        width={PEN_AREA_DEPTH}
        height={PEN_AREA_HALF * 2}
      />
      <rect
        x={VIEW_W - PEN_AREA_DEPTH}
        y={CENTER_Y - PEN_AREA_HALF}
        width={PEN_AREA_DEPTH}
        height={PEN_AREA_HALF * 2}
      />

      <rect
        x={0}
        y={CENTER_Y - GOAL_AREA_HALF}
        width={GOAL_AREA_DEPTH}
        height={GOAL_AREA_HALF * 2}
      />
      <rect
        x={VIEW_W - GOAL_AREA_DEPTH}
        y={CENTER_Y - GOAL_AREA_HALF}
        width={GOAL_AREA_DEPTH}
        height={GOAL_AREA_HALF * 2}
      />

      <circle cx={PEN_SPOT_X} cy={CENTER_Y} r={2} fill={LINE_COLOR} stroke="none" />
      <circle cx={VIEW_W - PEN_SPOT_X} cy={CENTER_Y} r={2} fill={LINE_COLOR} stroke="none" />

      {(() => {
        const dx = PEN_AREA_DEPTH - PEN_SPOT_X;
        const dy = Math.sqrt(PEN_ARC_R * PEN_ARC_R - dx * dx);
        const y1 = CENTER_Y - dy;
        const y2 = CENTER_Y + dy;
        return (
          <>
            <path
              d={`M ${PEN_AREA_DEPTH} ${y1} A ${PEN_ARC_R} ${PEN_ARC_R} 0 0 1 ${PEN_AREA_DEPTH} ${y2}`}
            />
            <path
              d={`M ${VIEW_W - PEN_AREA_DEPTH} ${y1} A ${PEN_ARC_R} ${PEN_ARC_R} 0 0 0 ${VIEW_W - PEN_AREA_DEPTH} ${y2}`}
            />
          </>
        );
      })()}

      <path d={`M 0 ${CORNER_R} A ${CORNER_R} ${CORNER_R} 0 0 1 ${CORNER_R} 0`} />
      <path
        d={`M ${VIEW_W - CORNER_R} 0 A ${CORNER_R} ${CORNER_R} 0 0 1 ${VIEW_W} ${CORNER_R}`}
      />
      <path
        d={`M ${VIEW_W} ${VIEW_H - CORNER_R} A ${CORNER_R} ${CORNER_R} 0 0 1 ${VIEW_W - CORNER_R} ${VIEW_H}`}
      />
      <path
        d={`M ${CORNER_R} ${VIEW_H} A ${CORNER_R} ${CORNER_R} 0 0 1 0 ${VIEW_H - CORNER_R}`}
      />

      <rect
        x={-GOAL_DEPTH}
        y={CENTER_Y - GOAL_HALF}
        width={GOAL_DEPTH}
        height={GOAL_HALF * 2}
      />
      <rect
        x={VIEW_W}
        y={CENTER_Y - GOAL_HALF}
        width={GOAL_DEPTH}
        height={GOAL_HALF * 2}
      />
    </g>
  );
}

function ZoneGrid() {
  const lines: React.ReactElement[] = [];
  for (let c = 1; c < GRID_COLS; c++) {
    const x = c * CELL_W;
    lines.push(
      <line
        key={`gv-${c}`}
        x1={x}
        y1={0}
        x2={x}
        y2={VIEW_H}
        stroke={GRID_COLOR}
        strokeWidth={1}
        strokeDasharray="3 3"
        vectorEffect="non-scaling-stroke"
      />
    );
  }
  for (let r = 1; r < GRID_ROWS; r++) {
    const y = r * CELL_H;
    lines.push(
      <line
        key={`gh-${r}`}
        x1={0}
        y1={y}
        x2={VIEW_W}
        y2={y}
        stroke={GRID_COLOR}
        strokeWidth={1}
        strokeDasharray="3 3"
        vectorEffect="non-scaling-stroke"
      />
    );
  }
  return <g aria-hidden="true">{lines}</g>;
}

export const FootballPitch = React.forwardRef<SVGSVGElement, FootballPitchProps>(
  function FootballPitch(
    {
      orientation = "horizontal",
      showGrid = false,
      children,
      className,
      style,
      ...rest
    },
    ref
  ) {
    const isVertical = orientation === "vertical";
    const viewBox = isVertical
      ? `0 0 ${VIEW_H} ${VIEW_W}`
      : `0 0 ${VIEW_W} ${VIEW_H}`;
    const aspectRatio = isVertical ? VIEW_H / VIEW_W : VIEW_W / VIEW_H;

    return (
      <svg
        ref={ref}
        viewBox={viewBox}
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label="Football pitch"
        className={className}
        style={{
          display: "block",
          width: "100%",
          height: "auto",
          aspectRatio,
          background: PITCH_GREEN,
          ...style,
        }}
        {...rest}
      >
        <g
          transform={
            isVertical ? `translate(0, ${VIEW_W}) rotate(-90)` : undefined
          }
        >
          <PitchMarkings />
          {showGrid && <ZoneGrid />}
          {children}
        </g>
      </svg>
    );
  }
);

export default FootballPitch;
