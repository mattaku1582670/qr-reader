import { Alert, Button, Card, Spinner } from "@heroui/react";
import {
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { ImageIcon, QrMark, UploadIcon } from "./icons";
import { fileToImageData, isSupportedImageFile } from "./imageLoader";
import { decodeQrImageData } from "./qrDecoder";
import { createScanResults } from "./resultClassifier";
import { ScanBatchCard } from "./ScanBatchCard";
import type { Notice, ScanBatch } from "./types";

const DEFAULT_NOTICE: Notice = {
  status: "accent",
  title: "画像を選択してください",
  description: "QRコードを含む静止画像を、この端末内だけで解析します。",
};

export function App() {
  const [batches, setBatches] = useState<ScanBatch[]>([]);
  const [notice, setNotice] = useState<Notice>(DEFAULT_NOTICE);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const batchesRef = useRef<ScanBatch[]>([]);

  useEffect(() => {
    batchesRef.current = batches;
  }, [batches]);

  useEffect(() => {
    return () => {
      batchesRef.current.forEach((batch) => URL.revokeObjectURL(batch.previewUrl));
    };
  }, []);

  const processFiles = useCallback(async (files: readonly File[]) => {
    const supportedFiles = files.filter(isSupportedImageFile);
    if (supportedFiles.length === 0) {
      setNotice({
        status: "danger",
        title: "画像を読み込めません",
        description: "PNG、JPEG、WebP、GIF、BMPの画像を選択してください。",
      });
      return;
    }

    setIsProcessing(true);
    let addedCount = 0;
    let noCodeCount = 0;
    let failedCount = files.length - supportedFiles.length;
    const newBatches: ScanBatch[] = [];

    for (const file of supportedFiles) {
      try {
        const imageData = await fileToImageData(file);
        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
        const values = decodeQrImageData(imageData);
        if (values.length === 0) {
          noCodeCount += 1;
          continue;
        }

        const previewUrl = URL.createObjectURL(file);
        newBatches.push({
          id: crypto.randomUUID(),
          sourceName: file.name || "クリップボード",
          scannedAt: Date.now(),
          previewUrl,
          results: createScanResults(values),
        });
        addedCount += 1;
      } catch {
        failedCount += 1;
      }
    }

    if (newBatches.length > 0) {
      setBatches((current) => [...newBatches.reverse(), ...current]);
    }

    if (addedCount > 0) {
      setNotice({
        status: "success",
        title: `${addedCount}枚の画像からQRコードを読み取りました`,
        description:
          noCodeCount + failedCount > 0
            ? `QRコード未検出: ${noCodeCount}枚、読込失敗: ${failedCount}枚`
            : undefined,
      });
    } else if (noCodeCount > 0 && failedCount === 0) {
      setNotice({
        status: "warning",
        title: "QRコードが見つかりませんでした",
        description: "QRコードが鮮明に写っている画像で、もう一度お試しください。",
      });
    } else {
      setNotice({
        status: "danger",
        title: "画像を解析できませんでした",
        description: "画像が破損していないか、対応形式であるかをご確認ください。",
      });
    }

    setIsProcessing(false);
  }, []);

  useEffect(() => {
    const handlePaste = (event: ClipboardEvent) => {
      if (isProcessing) return;
      const files = [...event.clipboardData?.items ?? []]
        .filter((item) => item.kind === "file" && item.type.startsWith("image/"))
        .map((item) => item.getAsFile())
        .filter((file): file is File => file !== null)
        .map((file, index) =>
          file.name
            ? file
            : new File([file], `クリップボード-${index + 1}.png`, { type: file.type }),
        );

      if (files.length > 0) {
        event.preventDefault();
        void processFiles(files);
      }
    };

    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, [isProcessing, processFiles]);

  const handleInput = (event: ChangeEvent<HTMLInputElement>) => {
    const files = [...(event.target.files ?? [])];
    event.target.value = "";
    if (files.length > 0) void processFiles(files);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (isProcessing) return;
    const files = [...event.dataTransfer.files];
    if (files.length > 0) void processFiles(files);
  };

  const handleDragEnter = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!isProcessing) setIsDragging(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setIsDragging(false);
    }
  };

  const deleteResult = (batchId: string, resultId: string) => {
    setBatches((current) =>
      current.flatMap((batch) => {
        if (batch.id !== batchId) return [batch];
        const results = batch.results.filter((result) => result.id !== resultId);
        if (results.length === 0) {
          URL.revokeObjectURL(batch.previewUrl);
          return [];
        }
        return [{ ...batch, results }];
      }),
    );
  };

  const clearAll = () => {
    batches.forEach((batch) => URL.revokeObjectURL(batch.previewUrl));
    setBatches([]);
    setNotice(DEFAULT_NOTICE);
  };

  const preventWindowDrop = (event: globalThis.DragEvent) => event.preventDefault();
  useEffect(() => {
    window.addEventListener("dragover", preventWindowDrop);
    window.addEventListener("drop", preventWindowDrop);
    return () => {
      window.removeEventListener("dragover", preventWindowDrop);
      window.removeEventListener("drop", preventWindowDrop);
    };
  }, []);

  return (
    <main className="app-shell">
      <header className="hero">
        <div className="brand-mark"><QrMark height={28} width={28} /></div>
        <div>
          <h2>QRリーダー</h2>
          <p className="hero-description">
            画像内のQRコードを読み取ります
          </p>
        </div>
      </header>

      <Card className="upload-card" variant="default">
        <Card.Content>
          <div
            className={`drop-zone${isDragging ? " drop-zone--active" : ""}${isProcessing ? " drop-zone--disabled" : ""}`}
            onDragEnter={handleDragEnter}
            onDragLeave={handleDragLeave}
            onDragOver={(event) => event.preventDefault()}
            onDrop={handleDrop}
          >
            <div className="drop-icon"><ImageIcon height={28} width={28} /></div>
            <h2>画像からQRコードを読み取る</h2>
            <p>画像をここにドロップ、またはクリップボードから貼り付け（Ctrl+V）</p>
            <input
              ref={inputRef}
              multiple
              accept=".png,.jpg,.jpeg,.webp,.gif,.bmp,image/png,image/jpeg,image/webp,image/gif,image/bmp"
              className="visually-hidden"
              type="file"
              onChange={handleInput}
            />
            <Button
              isDisabled={isProcessing}
              size="lg"
              variant="primary"
              onPress={() => inputRef.current?.click()}
            >
              {isProcessing ? <Spinner size="sm" /> : <UploadIcon />}
              {isProcessing ? "解析しています" : "画像を選択"}
            </Button>
            <p className="format-note">PNG、JPEG、WebP、GIF、BMPに対応</p>
          </div>
        </Card.Content>
      </Card>

      <section aria-atomic="true" aria-live="polite" className="notice-region">
        <Alert status={notice.status}>
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>{notice.title}</Alert.Title>
            {notice.description && <Alert.Description>{notice.description}</Alert.Description>}
          </Alert.Content>
        </Alert>
      </section>

      <section aria-labelledby="history-title" className="history-section">
        <div className="section-heading">
          <div>
            <h2 id="history-title">読み取り履歴</h2>
          </div>
          {batches.length > 0 && (
            <Button size="sm" variant="danger" onPress={clearAll}>
              すべて消去
            </Button>
          )}
        </div>

        {batches.length === 0 ? (
          <Card className="empty-state" variant="transparent">
            <Card.Content>
              <QrMark height={38} width={38} />
              <h3>読み取り結果はまだありません</h3>
              <p>解析に成功した結果がここに表示されます。</p>
            </Card.Content>
          </Card>
        ) : (
          <div className="batch-list">
            {batches.map((batch) => (
              <ScanBatchCard
                key={batch.id}
                batch={batch}
                onCopied={() => setNotice({ status: "success", title: "結果をコピーしました" })}
                onCopyError={() => setNotice({ status: "danger", title: "結果をコピーできませんでした" })}
                onDeleteResult={deleteResult}
              />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
