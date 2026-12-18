import { AlertCircle } from 'lucide-react';

export function errorMessage(err: unknown): string {
  if (err && typeof err === 'object' && 'message' in err) return String((err as { message: unknown }).message);
  return 'Erro desconhecido.';
}

export default function ErrorNotice({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="flex items-start gap-2 p-4 bg-neutral-100 border border-neutral-300 rounded">
      <AlertCircle size={18} className="text-neutral-700 flex-shrink-0 mt-0.5" />
      <div>
        <p className="text-sm font-semibold text-neutral-900">Não foi possível carregar os dados da base de dados.</p>
        <p className="text-xs text-neutral-600 mt-1 font-mono break-words">{message}</p>
      </div>
    </div>
  );
}
