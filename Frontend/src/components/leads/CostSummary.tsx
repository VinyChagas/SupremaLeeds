import { formatUsd } from '../../constants/pricing';

type ProgressState = {
  percent: number;
  phase: 'search' | 'details' | 'done';
};

type Props = {
  estimatePre: number;
  isLoading: boolean;
  progress: ProgressState | null;
  postCost: number | null;
};

export default function CostSummary({ estimatePre, isLoading, progress, postCost }: Props) {
  return (
    <div className="lead-cost">
      <div className="lead-cost__summary">
        <h3>Estimativa de custo</h3>
        <strong>{formatUsd(estimatePre)}</strong>
        <span>Esta e uma estimativa; o custo final sera calculado apos a execucao.</span>
        {postCost !== null && (
          <div className="lead-cost__post">
            <span>Custo final:</span>
            <strong>{formatUsd(postCost)}</strong>
          </div>
        )}
      </div>

      {isLoading && progress && (
        <div className="lead-cost__progress">
          <div className="lead-cost__progress-label">
            {progress.phase === 'search' ? 'Buscando empresas...' : 'Consultando detalhes...'}
          </div>
          <div className="lead-cost__progress-bar">
            <div style={{ width: `${progress.percent}%` }} />
          </div>
          <span className="lead-cost__progress-percent">{progress.percent}%</span>
        </div>
      )}
    </div>
  );
}
