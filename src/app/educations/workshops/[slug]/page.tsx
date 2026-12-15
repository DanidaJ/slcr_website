import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Calendar, ExternalLink } from "lucide-react";
import PageHeader from "@/components/the-college/PageHeader";
import WorkshopPlayer from "@/components/workshops/WorkshopPlayer";
import { getWorkshopBySlug } from "@/lib/data/workshops";

type PageProps = {
  params: Promise<{ slug: string }>;
};

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function isHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const item = await getWorkshopBySlug(slug);
  if (!item) {
    return { title: "Workshops | Sri Lanka College of Radiologists" };
  }
  return {
    title: `${item.title} | Sri Lanka College of Radiologists`,
    description:
      item.description ||
      "Workshop from the Sri Lanka College of Radiologists.",
  };
}

export const dynamic = "force-dynamic";

export default async function WorkshopWatchPage({ params }: PageProps) {
  const { slug } = await params;
  const item = await getWorkshopBySlug(slug);
  if (!item) notFound();

  const channelIsLink = Boolean(item.channelName && isHttpUrl(item.channelUrl));

  return (
    <>
      <PageHeader
        title="Workshops"
        eyebrow="Educations"
        subtitle="Hands-on training sessions and skill-building opportunities."
      />
      <section className="py-10 sm:py-14 lg:py-16 bg-white border-t border-gray-100">
        <div className="max-w-4xl mx-auto px-5 sm:px-6 lg:px-8">
          <Link
            href="/educations/workshops"
            className="inline-flex items-center text-sm text-navy/60 hover:text-navy transition-colors mb-8"
          >
            ← Back to all workshops
          </Link>

          <p className="text-xs text-navy/45 flex items-center gap-1.5 mb-4">
            <Calendar className="w-3.5 h-3.5" />
            {formatDate(item.publishedAt)}
          </p>

          <div className="mb-4 sm:mb-5">
            {item.channelName ? (
              channelIsLink ? (
                <a
                  href={item.channelUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-navy/70 hover:text-navy transition-colors"
                >
                  {item.channelName}
                  <ExternalLink className="h-3.5 w-3.5 text-gold" />
                </a>
              ) : (
                <p className="text-sm font-medium text-navy/70">{item.channelName}</p>
              )
            ) : null}
            <h1 className="mt-1.5 font-heading text-2xl sm:text-3xl lg:text-4xl font-extrabold text-navy tracking-tight leading-snug">
              <a
                href={item.youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-start gap-2 hover:text-navy/70 transition-colors"
              >
                <span>{item.title}</span>
                <ExternalLink className="mt-1.5 h-4 w-4 shrink-0 text-gold sm:mt-2 sm:h-5 sm:w-5" />
              </a>
            </h1>
            <div className="mt-4 w-12 h-0.5 bg-gold" />
          </div>

          <WorkshopPlayer
            videoId={item.youtubeId}
            title={item.title}
            poster={item.thumbnailUrl}
          />

          {item.description ? (
            <div className="mt-8 text-navy/70 text-[15px] sm:text-base leading-relaxed whitespace-pre-line">
              {item.description}
            </div>
          ) : null}
        </div>
      </section>
    </>
  );
}
