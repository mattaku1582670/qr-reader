import { Card, Chip } from "@heroui/react";
import { ResultCard } from "./ResultCard";
import type { ScanBatch } from "./types";

interface ScanBatchCardProps {
  batch: ScanBatch;
  onDeleteResult: (batchId: string, resultId: string) => void;
  onCopied: () => void;
  onCopyError: () => void;
}

const dateFormatter = new Intl.DateTimeFormat("ja-JP", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

export function ScanBatchCard({
  batch,
  onDeleteResult,
  onCopied,
  onCopyError,
}: ScanBatchCardProps) {
  return (
    <Card className="batch-card" variant="default">
      <Card.Header className="batch-card__header">
        <img alt="" className="source-thumbnail" src={batch.previewUrl} />
        <div className="batch-meta">
          <Card.Title className="batch-title">{batch.sourceName}</Card.Title>
          <Card.Description>
            {dateFormatter.format(batch.scannedAt)}
          </Card.Description>
        </div>
        <Chip color="success" size="sm" variant="soft">
          {batch.results.length}件
        </Chip>
      </Card.Header>
      <Card.Content className="batch-results">
        {batch.results.map((result) => (
          <ResultCard
            key={result.id}
            result={result}
            onCopied={onCopied}
            onCopyError={onCopyError}
            onDelete={() => onDeleteResult(batch.id, result.id)}
          />
        ))}
      </Card.Content>
    </Card>
  );
}
