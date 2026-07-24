import { Button, Card, Chip } from "@heroui/react";
import { copyText } from "./copyText";
import { CopyIcon, DeleteIcon, ExternalLinkIcon, ImageIcon } from "./icons";
import { isSafeWebUrl } from "./resultClassifier";
import type { ScanResult } from "./types";

interface ResultCardProps {
  result: ScanResult;
  onDelete: () => void;
  onCopied: () => void;
  onCopyError: () => void;
}

const kindLabels = {
  image: "画像",
  url: "リンク",
  text: "テキスト",
} as const;

export function ResultCard({
  result,
  onDelete,
  onCopied,
  onCopyError,
}: ResultCardProps) {
  const handleCopy = async () => {
    try {
      await copyText(result.text);
      onCopied();
    } catch {
      onCopyError();
    }
  };

  return (
    <Card className="result-card" variant="secondary">
      <Card.Header className="result-card__header">
        <Chip color={result.kind === "image" ? "accent" : "default"} size="sm" variant="soft">
          {kindLabels[result.kind]}
        </Chip>
        <Button
          aria-label="この結果を削除"
          className="result-delete"
          isIconOnly
          size="sm"
          variant="ghost"
          onPress={onDelete}
        >
          <DeleteIcon />
        </Button>
      </Card.Header>
      <Card.Content className="result-card__content">
        {result.kind === "image" && (
          <div className="result-image-frame">
            <img
              alt="QRコードの読み取り結果"
              className="result-image"
              loading="lazy"
              referrerPolicy="no-referrer"
              src={result.text.trim()}
            />
          </div>
        )}
        <pre className="result-value">{result.text}</pre>
      </Card.Content>
      <Card.Footer className="result-actions">
        <Button size="sm" variant="secondary" onPress={handleCopy}>
          <CopyIcon />
          コピー
        </Button>
        {result.kind === "url" && isSafeWebUrl(result.text) && (
          <a className="action-link" href={result.text.trim()} rel="noopener noreferrer" target="_blank">
            <ExternalLinkIcon />
            新しいタブで開く
          </a>
        )}
        {result.kind === "image" && (
          <a
            className="action-link"
            download={result.text.trim().startsWith("data:image/") ? "qr-image" : undefined}
            href={result.text.trim()}
            rel="noopener noreferrer"
            target={result.text.trim().startsWith("data:image/") ? undefined : "_blank"}
          >
            <ImageIcon />
            {result.text.trim().startsWith("data:image/") ? "画像を保存" : "画像を開いて保存"}
          </a>
        )}
      </Card.Footer>
    </Card>
  );
}
