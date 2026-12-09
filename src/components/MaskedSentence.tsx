import { Fragment } from "react";

interface MaskedSentenceProps {
  example: string;
  word: string;
  revealed: boolean;
}

export function MaskedSentence({ example, word, revealed }: MaskedSentenceProps) {
  if (!word || !example.includes(word)) {
    return <>{example}</>;
  }

  const parts = example.split(word);

  return (
    <>
      {parts.map((part, index) => (
        <Fragment key={`${index}-${part.slice(0, 8)}`}>
          {part}
          {index < parts.length - 1 ? (
            revealed ? (
              <mark className="sentence-answer">{word}</mark>
            ) : (
              <span
                className="sentence-blank"
                aria-label={`${word.length} 个字待填写`}
              >
                {Array.from(word).map((_, characterIndex) => (
                  <span className="blank-cell" key={characterIndex} />
                ))}
              </span>
            )
          ) : null}
        </Fragment>
      ))}
    </>
  );
}
