import { useCallback, useRef, useEffect } from 'react';
import { Text as KonvaText, Transformer } from 'react-konva';
import type Konva from 'konva';
import { useEditorStore } from '../../store/editorStore';
import type { TextElement } from '../../types';

function EditableText({ element }: { element: TextElement }) {
  const selection = useEditorStore((s) => s.selection);
  const setSelection = useEditorStore((s) => s.setSelection);
  const updateText = useEditorStore((s) => s.updateText);
  const toolMode = useEditorStore((s) => s.toolMode);
  const isSelected = selection?.id === element.id;
  const textRef = useRef<Konva.Text>(null);
  const trRef = useRef<Konva.Transformer>(null);

  useEffect(() => {
    if (isSelected && trRef.current && textRef.current) {
      trRef.current.nodes([textRef.current]);
      trRef.current.getLayer()?.batchDraw();
    }
  }, [isSelected]);

  const handleClick = useCallback((e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
    const state = useEditorStore.getState();
    if (state.pendingRoadType || state.pendingVehicleType || state.toolMode === 'trajectory') return;

    e.cancelBubble = true;
    setSelection({ type: 'text', id: element.id });
  }, [element.id, setSelection]);

  const handleDblClick = useCallback(() => {
    const textNode = textRef.current;
    if (!textNode) return;

    const stage = textNode.getStage();
    if (!stage) return;
    const stageBox = stage.container().getBoundingClientRect();
    const textPosition = textNode.getAbsolutePosition();
    const areaPosition = {
      x: stageBox.left + textPosition.x,
      y: stageBox.top + textPosition.y,
    };

    const textarea = document.createElement('textarea');
    document.body.appendChild(textarea);

    textarea.value = element.text;
    textarea.style.position = 'absolute';
    textarea.style.top = `${areaPosition.y}px`;
    textarea.style.left = `${areaPosition.x}px`;
    textarea.style.width = `${textNode.width() * textNode.scaleX()}px`;
    textarea.style.height = `${textNode.height() * textNode.scaleY()}px`;
    textarea.style.fontSize = `${element.fontSize}px`;
    textarea.style.border = '1px solid #3b82f6';
    textarea.style.padding = '2px';
    textarea.style.margin = '0';
    textarea.style.overflow = 'hidden';
    textarea.style.background = 'white';
    textarea.style.outline = 'none';
    textarea.style.resize = 'none';
    textarea.style.lineHeight = '1.2';
    textarea.style.fontFamily = 'sans-serif';
    textarea.style.transformOrigin = 'left top';
    textarea.style.zIndex = '9999';

    textarea.focus();

    const handleBlur = () => {
      updateText(element.id, { text: textarea.value });
      document.body.removeChild(textarea);
    };

    textarea.addEventListener('blur', handleBlur);
    textarea.addEventListener('keydown', (ke) => {
      if (ke.key === 'Enter' && !ke.shiftKey) {
        ke.preventDefault();
        textarea.blur();
      }
    });
  }, [element, updateText]);

  return (
    <>
      <KonvaText
        ref={textRef}
        x={element.x}
        y={element.y}
        text={element.text}
        fontSize={element.fontSize}
        fill={element.color}
        rotation={element.rotation}
        draggable={toolMode === 'select'}
        onClick={handleClick}
        onTap={handleClick}
        onDblClick={handleDblClick}
        onDblTap={handleDblClick}
        onDragEnd={(e) => {
          updateText(element.id, { x: e.target.x(), y: e.target.y() });
        }}
      />
      {isSelected && (
        <Transformer
          ref={trRef}
          rotateEnabled
          enabledAnchors={['middle-left', 'middle-right']}
          boundBoxFunc={(oldBox, newBox) => {
            if (newBox.width < 20) return oldBox;
            return newBox;
          }}
          onTransformEnd={() => {
            const node = textRef.current;
            if (node) {
              updateText(element.id, {
                x: node.x(),
                y: node.y(),
                fontSize: Math.round(element.fontSize * node.scaleX()),
                rotation: node.rotation(),
              });
              node.scaleX(1);
              node.scaleY(1);
            }
          }}
        />
      )}
    </>
  );
}

export function TextLayer() {
  const texts = useEditorStore((s) => s.texts);
  return (
    <>
      {texts.map((t) => (
        <EditableText key={t.id} element={t} />
      ))}
    </>
  );
}
