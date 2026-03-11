import { useRef, useEffect, useState, useCallback, forwardRef, useImperativeHandle } from 'react';
import { Stage, Layer, Rect, Circle, Group, Text, Line, Transformer } from 'react-konva';

const PIXELS_PER_METER = 80;

function FurnitureShape({ item, isSelected, onSelect, onChange, readOnly }) {
  const shapeRef = useRef(null);
  const trRef = useRef(null);

  useEffect(() => {
    if (isSelected && trRef.current && shapeRef.current) {
      trRef.current.nodes([shapeRef.current]);
      trRef.current.getLayer().batchDraw();
    }
  }, [isSelected]);

  const w = item.width * PIXELS_PER_METER * (item.scaleX || 1);
  const d = item.depth * PIXELS_PER_METER * (item.scaleY || 1);

  const handleDragEnd = (e) => {
    onChange({
      ...item,
      x: e.target.x(),
      y: e.target.y(),
    });
  };

  const handleTransformEnd = () => {
    const node = shapeRef.current;
    const scaleX = node.scaleX();
    const scaleY = node.scaleY();
    node.scaleX(1);
    node.scaleY(1);
    onChange({
      ...item,
      x: node.x(),
      y: node.y(),
      scaleX: (item.scaleX || 1) * scaleX,
      scaleY: (item.scaleY || 1) * scaleY,
      rotation: node.rotation(),
    });
  };

  return (
    <>
      <Group
        ref={shapeRef}
        x={item.x}
        y={item.y}
        rotation={item.rotation || 0}
        draggable={!readOnly}
        onClick={readOnly ? undefined : onSelect}
        onTap={readOnly ? undefined : onSelect}
        onDragEnd={readOnly ? undefined : handleDragEnd}
        onTransformEnd={readOnly ? undefined : handleTransformEnd}
      >
        {item.shape === 'circle' ? (
          <Circle
            radius={w / 2}
            fill={item.color}
            stroke={isSelected ? '#0a0a0a' : 'rgba(0,0,0,0.12)'}
            strokeWidth={isSelected ? 2 : 1}
            shadowBlur={isSelected ? 6 : 2}
            shadowColor={isSelected ? 'rgba(0,0,0,0.2)' : 'rgba(0,0,0,0.1)'}
          />
        ) : item.shape === 'lshape' ? (
          <Line
            points={[0, 0, w, 0, w, d * 0.6, w * 0.5, d * 0.6, w * 0.5, d, 0, d]}
            closed
            fill={item.color}
            stroke={isSelected ? '#0a0a0a' : 'rgba(0,0,0,0.12)'}
            strokeWidth={isSelected ? 2 : 1}
            shadowBlur={isSelected ? 6 : 2}
            shadowColor={isSelected ? 'rgba(0,0,0,0.2)' : 'rgba(0,0,0,0.1)'}
            offsetX={w / 2}
            offsetY={d / 2}
          />
        ) : (
          <Rect
            width={w}
            height={d}
            fill={item.color}
            cornerRadius={4}
            stroke={isSelected ? '#0a0a0a' : 'rgba(0,0,0,0.12)'}
            strokeWidth={isSelected ? 2 : 1}
            shadowBlur={isSelected ? 6 : 2}
            shadowColor={isSelected ? 'rgba(0,0,0,0.2)' : 'rgba(0,0,0,0.1)'}
            offsetX={w / 2}
            offsetY={d / 2}
          />
        )}
        <Text
          text={item.icon}
          fontSize={Math.min(w, d) * 0.4}
          offsetX={Math.min(w, d) * 0.2}
          offsetY={Math.min(w, d) * 0.2}
          listening={false}
        />
        <Text
          text={item.name}
          fontSize={9}
          fill="rgba(0,0,0,0.7)"
          y={item.shape === 'circle' ? w / 2 + 4 : d / 2 + 4}
          offsetX={item.name.length * 2.5}
          listening={false}
        />
      </Group>
      {isSelected && !readOnly && (
        <Transformer
          ref={trRef}
          rotateEnabled={true}
          enabledAnchors={['top-left', 'top-right', 'bottom-left', 'bottom-right']}
          boundBoxFunc={(oldBox, newBox) => {
            if (newBox.width < 20 || newBox.height < 20) return oldBox;
            return newBox;
          }}
        />
      )}
    </>
  );
}

const Canvas2D = forwardRef(function Canvas2D({ room, furniture, selectedId, onSelectItem, onUpdateItem, containerRef, readOnly }, ref) {
  const stageRef = useRef(null);
  const [stageSize, setStageSize] = useState({ width: 800, height: 600 });

  // Expose captureSnapshot to parent via ref
  useImperativeHandle(ref, () => ({
    captureSnapshot: () => {
      if (!stageRef.current) return null;
      return stageRef.current.toDataURL({ pixelRatio: 0.5 });
    },
  }), []);

  useEffect(() => {
    const updateSize = () => {
      if (containerRef?.current) {
        setStageSize({
          width: containerRef.current.offsetWidth,
          height: containerRef.current.offsetHeight,
        });
      }
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, [containerRef]);

  // Room dimensions in pixels
  const roomW = room.width * PIXELS_PER_METER;
  const roomL = room.length * PIXELS_PER_METER;
  const offsetX = (stageSize.width - roomW) / 2;
  const offsetY = (stageSize.height - roomL) / 2;

  // Compute room shape points for L-shaped rooms
  const getRoomShapePoints = () => {
    if (room.shape === 'l-shaped') {
      // L-shape: full width top portion, left half bottom portion
      const cutW = roomW * 0.5;  // right half cut
      const cutL = roomL * 0.4;  // bottom 40% cut
      return [
        0, 0,
        roomW, 0,
        roomW, roomL - cutL,
        roomW - cutW, roomL - cutL,
        roomW - cutW, roomL,
        0, roomL,
      ];
    }
    // rectangular and open-plan use simple rect
    return [0, 0, roomW, 0, roomW, roomL, 0, roomL];
  };

  const roomPoints = getRoomShapePoints();

  // Grid lines
  const gridLines = [];
  for (let x = 0; x <= room.width; x++) {
    gridLines.push(
      <Line
        key={`gv-${x}`}
        points={[offsetX + x * PIXELS_PER_METER, offsetY, offsetX + x * PIXELS_PER_METER, offsetY + roomL]}
        stroke="rgba(0,0,0,0.06)"
        strokeWidth={1}
      />
    );
  }
  for (let y = 0; y <= room.length; y++) {
    gridLines.push(
      <Line
        key={`gh-${y}`}
        points={[offsetX, offsetY + y * PIXELS_PER_METER, offsetX + roomW, offsetY + y * PIXELS_PER_METER]}
        stroke="rgba(255,255,255,0.04)"
        strokeWidth={1}
      />
    );
  }

  // Dimension labels
  const dimLabels = (
    <>
      <Text
        x={offsetX + roomW / 2 - 20}
        y={offsetY - 22}
        text={`${room.width}m`}
        fontSize={12}
        fill="rgba(0,0,0,0.4)"
      />
      <Text
        x={offsetX - 30}
        y={offsetY + roomL / 2 - 6}
        text={`${room.length}m`}
        fontSize={12}
        fill="rgba(0,0,0,0.4)"
        rotation={-90}
      />
    </>
  );

  // Open-plan divider line
  const openPlanDivider = room.shape === 'open-plan' ? (
    <Line
      points={[offsetX + roomW * 0.6, offsetY + 8, offsetX + roomW * 0.6, offsetY + roomL - 8]}
      stroke="rgba(0,0,0,0.15)"
      strokeWidth={2}
      dash={[8, 6]}
    />
  ) : null;

  const handleStageClick = (e) => {
    if (e.target === e.target.getStage() || e.target.getParent() === e.target.getStage()?.findOne('.roomLayer')) {
      onSelectItem(null);
    }
  };

  return (
    <Stage
      ref={stageRef}
      width={stageSize.width}
      height={stageSize.height}
      onClick={handleStageClick}
      onTap={handleStageClick}
      style={{ background: '#f8f8f8' }}
    >
      <Layer name="roomLayer">
        {/* Floor */}
        <Line
          points={roomPoints.map((p, i) => i % 2 === 0 ? p + offsetX : p + offsetY)}
          closed
          fill={room.floor_color || '#D4A574'}
          opacity={0.35}
        />
        {/* Walls */}
        <Line
          points={roomPoints.map((p, i) => i % 2 === 0 ? p + offsetX : p + offsetY)}
          closed
          stroke={room.wall_color || '#333333'}
          strokeWidth={2}
          opacity={0.5}
        />
        {/* Grid */}
        {gridLines}
        {/* Open-plan divider */}
        {openPlanDivider}
        {/* Dimensions */}
        {dimLabels}
      </Layer>
      <Layer>
        {furniture.map((item) => (
          <FurnitureShape
            key={item.id}
            item={{
              ...item,
              x: offsetX + item.x,
              y: offsetY + item.y,
            }}
            isSelected={selectedId === item.id}
            onSelect={() => onSelectItem(item.id)}
            onChange={(updated) => {
              onUpdateItem({
                ...updated,
                x: updated.x - offsetX,
                y: updated.y - offsetY,
              });
            }}
            readOnly={readOnly}
          />
        ))}
      </Layer>
    </Stage>
  );
});

export default Canvas2D;
