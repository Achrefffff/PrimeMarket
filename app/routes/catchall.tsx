import {Link} from 'react-router';

export function loader() {
  throw new Response('Page introuvable', {status: 404});
}

export default function CatchAll() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center px-6 text-center">
      <h1 className="text-3xl font-semibold text-[#0B1F3A]">Page introuvable</h1>
      <p className="mt-3 text-slate-600">
        La page demandée n’existe pas ou a été déplacée.
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex min-h-11 items-center rounded-full bg-[#0077CC] px-6 text-sm font-medium text-white"
      >
        Retour à l’accueil
      </Link>
    </main>
  );
}
