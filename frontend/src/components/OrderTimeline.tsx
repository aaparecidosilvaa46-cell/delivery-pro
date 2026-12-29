import { ORDER_FLOW, orderStatusLabel, type OrderStatus } from '../types';

export default function OrderTimeline({ status }: { status: OrderStatus }) {
  const terminal = status === 'recusado' || status === 'cancelado';
  const currentIdx = ORDER_FLOW.indexOf(status);
  const done = status === 'entregue' || status === 'avaliado';

  if (terminal) {
    return (
      <div className="rounded-2xl bg-red-50 p-4 text-center font-extrabold text-brand dark:bg-red-950">
        ❌ Pedido {status === 'recusado' ? 'recusado pela loja' : 'cancelado'}.
      </div>
    );
  }

  return (
    <ol className="space-y-0">
      {ORDER_FLOW.map((step, i) => {
        const isDone = done || i < currentIdx;
        const isCurrent = !done && i === currentIdx;
        return (
          <li key={step} className="relative flex gap-3 pb-6 last:pb-0">
            {i < ORDER_FLOW.length - 1 && (
              <span className={`absolute left-[15px] top-8 h-full w-1 ${isDone ? 'bg-green-500' : 'bg-red-100 dark:bg-neutral-700'}`} />
            )}
            <span className={`z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-black text-white ${
              isDone ? 'bg-green-500' : isCurrent ? 'bg-brand shadow-brand' : 'bg-neutral-300 dark:bg-neutral-700'
            }`}>
              {isDone ? '✓' : i + 1}
            </span>
            <div className="pt-1">
              <p className={`font-extrabold ${isCurrent ? 'text-brand' : ''}`}>{orderStatusLabel(step)}</p>
              {isCurrent && <p className="text-sm text-neutral-500">Seu pedido está aqui agora.</p>}
              {isDone && <p className="text-sm text-green-600">Concluído</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
