import {
  formatEvidenceValue,
  getFieldMeta,
  humanizeKey
} from "@/lib/detection/evidenceLabels";

type EvidenceViewerProps = {
  evidence: Record<string, unknown>;
};

export function EvidenceViewer({ evidence }: EvidenceViewerProps) {
  const entries = Object.entries(evidence);

  if (entries.length === 0) {
    return <div className="muted">Sin evidencia adicional.</div>;
  }

  return (
    <div className="evidence-grid">
      {entries.map(([key, value]) => (
        <EvidenceField key={key} fieldKey={key} value={value} />
      ))}
    </div>
  );
}

function EvidenceField({ fieldKey, value }: { fieldKey: string; value: unknown }) {
  const meta = getFieldMeta(fieldKey);

  if (meta.format === "chips" && Array.isArray(value)) {
    return (
      <div className="evidence-field full">
        <div className="evidence-label">{meta.label}</div>
        <div className="evidence-chip-row">
          {value.map((item, index) => (
            <span className="evidence-chip" key={`${fieldKey}-${index}`}>
              {String(item)}
            </span>
          ))}
        </div>
      </div>
    );
  }

  if (meta.format === "table" && Array.isArray(value) && value.every((item) => typeof item === "object" && item !== null)) {
    const rows = value as Record<string, unknown>[];
    const columns =
      meta.tableColumns ??
      [...new Set(rows.flatMap((row) => Object.keys(row)))];

    return (
      <div className="evidence-field full">
        <div className="evidence-label">{meta.label}</div>
        <div className="evidence-table-wrap">
          <table className="evidence-table">
            <thead>
              <tr>
                {columns.map((column) => (
                  <th key={column}>{getFieldMeta(column).label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, rowIndex) => (
                <tr key={`${fieldKey}-row-${rowIndex}`}>
                  {columns.map((column) => (
                    <td key={column}>
                      {renderCellValue(column, row[column])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (Array.isArray(value)) {
    return (
      <div className="evidence-field full">
        <div className="evidence-label">{meta.label}</div>
        <div className="evidence-chip-row">
          {value.map((item, index) => (
            <span className="evidence-chip" key={`${fieldKey}-${index}`}>
              {typeof item === "object" ? JSON.stringify(item) : String(item)}
            </span>
          ))}
        </div>
      </div>
    );
  }

  if (typeof value === "object" && value !== null) {
    return (
      <div className="evidence-field full">
        <div className="evidence-label">{meta.label}</div>
        <div className="evidence-nested">
          {Object.entries(value as Record<string, unknown>).map(([nestedKey, nestedValue]) => (
            <div className="evidence-row" key={nestedKey}>
              <span className="evidence-label">{humanizeKey(nestedKey)}</span>
              <span className="evidence-value">{renderCellValue(nestedKey, nestedValue)}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="evidence-row">
      <span className="evidence-label">{meta.label}</span>
      <span className="evidence-value">{formatEvidenceValue(fieldKey, value)}</span>
    </div>
  );
}

function renderCellValue(key: string, value: unknown): string {
  if (Array.isArray(value)) {
    return value.map((item) => String(item)).join(", ");
  }
  return formatEvidenceValue(key, value);
}
