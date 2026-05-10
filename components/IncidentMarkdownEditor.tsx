"use client";

type Props = {
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
};

/** 본문 마크다운 소스 입력(StackEdit 페이지로 가는 버튼은 부모 헤더 행에서 처리). */
export default function IncidentMarkdownEditor({
  value,
  onChange,
  placeholder,
}: Props) {
  return (
    <div className="space-y-3">
      <textarea
        name="summary_kr"
        aria-labelledby="incident-body-label"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={16}
        className="input-minimal font-mono text-sm leading-relaxed resize-y min-h-[280px]"
        placeholder={placeholder}
      />

      <p className="text-sm text-base-content/45">
        StackEdit 전용 페이지에서 편집한 뒤「반영 후 돌아가기」하면 이 폼과
        합쳐집니다. 짧은 수정은 위 입력란에서 바로 해도 됩니다.
      </p>

      <p className="text-xs text-base-content/40 uppercase tracking-wider leading-relaxed">
        UI는 오픈소스{" "}
        <a
          href="https://github.com/benweet/stackedit"
          target="_blank"
          rel="noopener noreferrer"
          className="text-accent hover:underline normal-case"
        >
          StackEdit
        </a>
        ·{" "}
        <a
          href="https://stackedit.io/app"
          target="_blank"
          rel="noopener noreferrer"
          className="text-accent hover:underline normal-case"
        >
          stackedit.io
        </a>
      </p>
    </div>
  );
}
