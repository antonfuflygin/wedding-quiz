import Link from 'next/link';

export default function HomePage() {
  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-primary-700 mb-4">Свадебный квиз</h1>
        <p className="text-stone-600 mb-8">Интерактивный квиз для гостей свадьбы</p>
        <Link
          href="/admin"
          className="inline-block bg-primary-500 text-white font-semibold py-3 px-8 rounded-xl hover:bg-primary-600 shadow-sm"
        >
          Панель администратора
        </Link>
      </div>
    </main>
  );
}
