type Props = {
  leads: unknown[];
  disabled?: boolean;
  onExport: () => void;
};

export default function ExportButtons({ leads, disabled, onExport }: Props) {
  const isDisabled = disabled || leads.length === 0;

  return (
    <div className="lead-export">
      <button type="button" onClick={onExport} disabled={isDisabled}>
        Baixar Excel (CSV)
      </button>
    </div>
  );
}
