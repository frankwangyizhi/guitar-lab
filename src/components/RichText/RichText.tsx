import { parseRichText } from './parse';

export function RichText({ text }: { text: string }) {
  return (
    <div className="rich-text">
      {parseRichText(text).map((lines, i) => (
        <p key={i}>
          {lines.map((segments, j) => (
            <span key={j}>
              {j > 0 && <br />}
              {segments.map((s, k) => (s.bold ? <strong key={k}>{s.text}</strong> : <span key={k}>{s.text}</span>))}
            </span>
          ))}
        </p>
      ))}
    </div>
  );
}
