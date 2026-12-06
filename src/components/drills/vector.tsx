import { memo } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';

import {
  fanTriangles,
  outlineSegments,
  triangleBox,
  type Point,
  type Stroke,
  type VectorShape,
} from '@/lib/drills/vector';

/**
 * A figure drawn from shapes in a 100 by 100 box (see src/lib/drills/vector.ts), scaled to
 * `size` points. Hidden from screen readers: the control around it carries the figure's
 * description, which is how the site makes these drills accessible too.
 */
export const VectorArt = memo(function VectorArt({ shapes, size }: { shapes: VectorShape[]; size: number }) {
  const k = size / 100;
  return (
    <View
      style={{ width: size, height: size }}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      {shapes.map((shape, index) => (
        <ShapeView key={index} shape={shape} k={k} />
      ))}
    </View>
  );
});

function ShapeView({ shape, k }: { shape: VectorShape; k: number }) {
  switch (shape.kind) {
    case 'rect':
      return (
        <View
          style={{
            position: 'absolute',
            left: shape.x * k,
            top: shape.y * k,
            width: shape.width * k,
            height: shape.height * k,
            borderRadius: (shape.radius ?? 0) * k,
            backgroundColor: shape.fill,
          }}
        />
      );
    case 'circle':
      return <CircleView cx={shape.cx} cy={shape.cy} r={shape.r} fill={shape.fill} stroke={shape.stroke} k={k} />;
    case 'polygon':
      return (
        <>
          {shape.fill ? <FilledPolygon points={shape.points} color={shape.fill} k={k} /> : null}
          {shape.stroke ? <OutlinedPolygon points={shape.points} stroke={shape.stroke} k={k} /> : null}
        </>
      );
  }
}

function CircleView({
  cx,
  cy,
  r,
  fill,
  stroke,
  k,
}: {
  cx: number;
  cy: number;
  r: number;
  fill?: string;
  stroke?: Stroke;
  k: number;
}) {
  // An SVG stroke is centred on the radius, half outside it.
  const outer = stroke ? r + stroke.width / 2 : r;
  const style: ViewStyle = {
    position: 'absolute',
    left: (cx - outer) * k,
    top: (cy - outer) * k,
    width: outer * 2 * k,
    height: outer * 2 * k,
    borderRadius: outer * k,
    backgroundColor: fill,
    borderWidth: stroke ? stroke.width * k : 0,
    borderColor: stroke?.color,
  };
  return <View style={style} />;
}

function FilledPolygon({ points, color, k }: { points: Point[]; color: string; k: number }) {
  const scaled = points.map((p) => ({ x: p.x * k, y: p.y * k }));
  return (
    <>
      {fanTriangles(scaled, 0.35).map((triangle, index) => {
        const box = triangleBox(...triangle);
        if (!box) return null;
        const width = box.borderLeft + box.borderRight;
        const height = box.borderBottom;
        // Rotate about the box's own centre: where the centre lands is worked out from
        // the top left corner the geometry places.
        const rad = (box.angle * Math.PI) / 180;
        const cx = box.left + (width / 2) * Math.cos(rad) - (height / 2) * Math.sin(rad);
        const cy = box.top + (width / 2) * Math.sin(rad) + (height / 2) * Math.cos(rad);
        return (
          <View
            key={index}
            style={[
              styles.triangle,
              {
                left: cx - width / 2,
                top: cy - height / 2,
                borderLeftWidth: box.borderLeft,
                borderRightWidth: box.borderRight,
                borderBottomWidth: box.borderBottom,
                borderBottomColor: color,
                transform: [{ rotate: `${box.angle}deg` }],
              },
            ]}
          />
        );
      })}
    </>
  );
}

function OutlinedPolygon({ points, stroke, k }: { points: Point[]; stroke: Stroke; k: number }) {
  const width = stroke.width * k;
  return (
    <>
      {outlineSegments(points).map((segment, index) => (
        <View
          key={`edge-${index}`}
          style={{
            position: 'absolute',
            left: segment.cx * k - (segment.length * k) / 2,
            top: segment.cy * k - width / 2,
            width: segment.length * k,
            height: width,
            backgroundColor: stroke.color,
            transform: [{ rotate: `${segment.angle}deg` }],
          }}
        />
      ))}
      {points.map((p, index) => (
        <View
          key={`corner-${index}`}
          style={{
            position: 'absolute',
            left: p.x * k - width / 2,
            top: p.y * k - width / 2,
            width,
            height: width,
            borderRadius: width / 2,
            backgroundColor: stroke.color,
          }}
        />
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  triangle: {
    position: 'absolute',
    width: 0,
    height: 0,
    borderStyle: 'solid',
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    backgroundColor: 'transparent',
  },
});
