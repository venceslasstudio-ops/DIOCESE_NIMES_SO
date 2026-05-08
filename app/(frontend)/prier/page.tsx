import { type Metadata } from 'next';
import { AelfClient } from '@/lib/aelf/client';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { CouleurLiturgiqueBadge } from '@/components/prier/couleur-badge';
import { PrierPageTracker } from '@/components/prier/prier-page-tracker';
import { CalendarIcon } from 'lucide-react';
import { HtmlRenderer } from '@/components/prier/html-renderer';

export const revalidate = 3600; // ISR cache every hour

export const metadata: Metadata = {
  title: 'Prier aujourd\'hui — Nîmes Sud-Ouest',
  description: 'Textes du jour, saint du jour et couleur liturgique pour nourrir votre prière quotidienne.',
};

export default async function PrierPage() {
  const aelfClient = new AelfClient();
  
  // Utilisation du fuseau horaire de Paris pour éviter les décalages de date sur le serveur UTC
  const formatter = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' });
  const [month, day, year] = formatter.format(new Date()).split('/');
  const todayDate = new Date(Number(year), Number(month) - 1, Number(day));
  
  const todayStr = format(todayDate, 'yyyy-MM-dd');
  const formattedDateStr = format(todayDate, 'EEEE d MMMM yyyy', { locale: fr });

  const data = await aelfClient.getLecturesDuJour(todayStr);

  if ('fallbackIframeUrl' in data) {
    return (
      <main className="container mx-auto px-4 py-12 max-w-4xl relative min-h-screen">
        <header className="mb-10 text-center">
          <div className="inline-flex items-center justify-center space-x-2 text-sm text-neutral-500 dark:text-neutral-400 font-medium mb-3">
            <CalendarIcon className="w-4 h-4" />
            <span className="capitalize">{formattedDateStr}</span>
          </div>
          <h1 className="text-3xl md:text-5xl font-bold text-primary dark:text-neutral-100 mb-6">
            Prier aujourd&apos;hui
          </h1>
        </header>

        <div className="w-full aspect-[4/5] md:aspect-video rounded-xl overflow-hidden border border-neutral-200 dark:border-neutral-800 shadow-sm">
          <iframe
            src={data.fallbackIframeUrl}
            className="w-full h-full"
            title="Lectures du jour AELF"
            sandbox="allow-scripts allow-same-origin"
          />
        </div>
        <PrierPageTracker date={todayStr} />
      </main>
    );
  }

  const response = data;
  const { informations, messes } = response;

  return (
    <main className="container mx-auto px-4 py-8 md:py-12 mt-16 max-w-4xl relative min-h-[calc(100vh-4rem)]">
      <header className="mb-12 text-center">
        <div className="inline-flex items-center justify-center space-x-2 text-sm text-neutral-500 dark:text-neutral-400 font-medium mb-4">
          <CalendarIcon className="w-4 h-4" />
          <span className="capitalize">{formattedDateStr}</span>
        </div>

        <h1 className="text-4xl md:text-5xl font-bold text-neutral-900 dark:text-neutral-100 mb-6">
          Lectures du jour
        </h1>

        <div className="inline-flex flex-wrap items-center justify-center gap-3 bg-white/60 dark:bg-neutral-900/60 backdrop-blur-md px-5 py-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 shadow-sm mx-auto">
          {informations.jour_liturgique_nom ? <span className="font-medium text-neutral-800 dark:text-neutral-200">
              {informations.jour_liturgique_nom}
            </span> : null}

          {informations.fete ? <>
              <span className="text-neutral-300 dark:text-neutral-700 hidden sm:inline">
                •
              </span>
              <span className="text-neutral-600 dark:text-neutral-400">
                {informations.fete}
              </span>
            </> : null}

          {informations.couleur ? <CouleurLiturgiqueBadge couleur={informations.couleur} className="ml-2" /> : null}
        </div>
      </header>

      <div className="space-y-16">
        {messes.map((messe, mIndex) => (
          <section key={mIndex} className="space-y-10">
            {messes.length > 1 ? <h2 className="text-2xl font-semibold text-center border-b border-neutral-200 dark:border-neutral-800 pb-4 text-neutral-800 dark:text-neutral-200">
                {messe.nom}
              </h2> : null}

            <div className="space-y-12">
              {messe.lectures.map((lecture, lIndex) => (
                <article
                  key={lIndex}
                  className="bg-white/80 dark:bg-[#1C211D]/80 backdrop-blur-sm rounded-3xl p-6 md:p-10 shadow-sm border border-neutral-200/50 dark:border-neutral-800/50"
                >
                  <header className="mb-6 max-w-prose mx-auto">
                    <span className="text-xs font-bold tracking-widest uppercase text-primary dark:text-primary/80 block mb-3">
                      {lecture.type}
                    </span>
                    <h3 className="text-2xl md:text-3xl font-bold text-neutral-900 dark:text-neutral-100 mb-2">
                      {lecture.titre}
                    </h3>
                    {lecture.ref ? <p className="text-sm text-neutral-500 dark:text-neutral-400 italic">
                        {lecture.ref}
                      </p> : null}
                  </header>

                  <HtmlRenderer html={lecture.contenu} />
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>

      <PrierPageTracker date={todayStr} />
    </main>
  );
}
