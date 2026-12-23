"use client";

import { useRef, useState } from "react";
import { Bold, List } from "lucide-react";
import {
  plainToEditorHtml,
  richTextToPlain,
  sanitizeRichText,
} from "@/lib/rich-text";

export default function RichTextEditor({
  name,
  id,
  initialHtml = "",
  maxLength = 400,
  placeholder = "",
  defaultList = false,
}: {
  name: string;
  id?: string;
  initialHtml?: string;
  maxLength?: number;
  placeholder?: string;
  defaultList?: boolean;
}) {
  const [initialHtmlValue] = useState(() => {
    const html = plainToEditorHtml(initialHtml);
    if (defaultList) {
      if (!html) return "<ul><li><br></li></ul>";
      if (!/<li\b/i.test(html)) {
        const plain = richTextToPlain(html);
        if (plain) {
          return `<ul>${plain
            .split(/\n+/)
            .filter((line) => line.trim())
            .map((line) => `<li>${line.trim()}</li>`)
            .join("")}</ul>`;
        }
      }
    }
    return html;
  });
  const editorRef = useRef<HTMLDivElement>(null);
  const lastValidRef = useRef(initialHtmlValue);
  const [html, setHtml] = useState(initialHtmlValue);
  const [limitHit, setLimitHit] = useState(false);
  const plainLength = richTextToPlain(html).length;

  const sync = () => {
    const editor = editorRef.current;
    if (!editor) return;
    const nextHtml = sanitizeRichText(editor.innerHTML);
    const plain = richTextToPlain(nextHtml);
    if (plain.length > maxLength) {
      editor.innerHTML = lastValidRef.current;
      setLimitHit(true);
      return;
    }
    setLimitHit(false);
    lastValidRef.current = nextHtml;
    setHtml(nextHtml);
  };

  const runCommand = (command: "bold" | "insertUnorderedList") => {
    editorRef.current?.focus();
    document.execCommand(command, false);
    sync();
  };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 rounded-t-lg border border-b-0 border-line bg-ice px-2 py-1.5">
        <button
          type="button"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => runCommand("bold")}
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line bg-white px-2.5 text-xs font-700 text-navy hover:border-brand/40"
          title="Bold selected text"
        >
          <Bold size={14} />
          Bold
        </button>
        <button
          type="button"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => runCommand("insertUnorderedList")}
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line bg-white px-2.5 text-xs font-700 text-navy hover:border-brand/40"
          title="Bullet list"
        >
          <List size={14} />
          Bullets
        </button>
        <span
          className={`ml-auto text-xs ${
            limitHit || plainLength >= maxLength
              ? "font-600 text-red-600"
              : "text-muted"
          }`}
        >
          {plainLength}/{maxLength}
        </span>
      </div>
      <div
        ref={editorRef}
        id={id}
        contentEditable
        role="textbox"
        aria-multiline="true"
        suppressContentEditableWarning
        data-placeholder={placeholder}
        onInput={sync}
        onBlur={sync}
        className="rich-editor min-h-[110px] rounded-b-lg border border-line bg-white px-3 py-2.5 text-sm leading-relaxed text-navy outline-none focus:border-brand"
        dangerouslySetInnerHTML={{ __html: initialHtmlValue }}
      />
      <input type="hidden" name={name} value={html} />
      {limitHit && (
        <p className="field-error">
          Maximum {maxLength} characters allowed.
        </p>
      )}
    </div>
  );
}
