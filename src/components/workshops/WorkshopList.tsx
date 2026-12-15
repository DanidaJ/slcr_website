"use client";

import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { ArrowRight, Calendar } from "lucide-react";
import type { Workshop } from "@/lib/types";
import { fadeUp } from "@/lib/motion";

const VIEWPORT = { once: true, margin: "-40px" } as const;

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

type WorkshopListProps = {
  items: Workshop[];
};

export default function WorkshopList({ items }: WorkshopListProps) {
  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-navy/10 bg-surface px-6 py-16 text-center">
        <p className="text-navy/50 text-sm sm:text-base">
          No workshops have been published yet. Please check back soon.
        </p>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-navy/10">
      {items.map((item, index) => (
        <motion.li
          key={item._id ?? item.slug}
          variants={fadeUp(index * 0.06)}
          initial="hidden"
          whileInView="visible"
          viewport={VIEWPORT}
          className="py-8 sm:py-10 first:pt-0 last:pb-0"
        >
          <article className="flex flex-col sm:flex-row gap-5 sm:gap-8">
            <Link
              href={`/educations/workshops/${item.slug}`}
              className="group relative block w-full sm:w-64 md:w-72 aspect-video flex-shrink-0 rounded-xl overflow-hidden border border-navy/10 shadow-sm hover:shadow-md transition-shadow bg-navy/5"
            >
              {item.thumbnailUrl ? (
                <Image
                  src={item.thumbnailUrl}
                  alt={item.title}
                  fill
                  sizes="(max-width: 640px) 100vw, 288px"
                  className="object-cover group-hover:scale-[1.03] transition-transform duration-500"
                />
              ) : null}
            </Link>

            <div className="flex-1 min-w-0 flex flex-col">
              <p className="text-xs text-navy/45 flex items-center gap-1.5 mb-2">
                <Calendar className="w-3.5 h-3.5" />
                {formatDate(item.publishedAt)}
              </p>
              <h2 className="font-heading text-lg sm:text-xl lg:text-2xl font-bold text-navy leading-snug">
                <Link
                  href={`/educations/workshops/${item.slug}`}
                  className="hover:text-navy/70 transition-colors"
                >
                  {item.title}
                </Link>
              </h2>
              {item.description ? (
                <p className="mt-3 text-sm sm:text-base text-navy/60 leading-relaxed line-clamp-3">
                  {item.description}
                </p>
              ) : null}
              <div className="mt-5">
                <Link
                  href={`/educations/workshops/${item.slug}`}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-navy/15 bg-white text-sm font-medium text-navy hover:border-gold/50 hover:text-navy/80 transition-all group"
                >
                  <ArrowRight className="w-4 h-4 text-gold group-hover:translate-x-0.5 transition-transform" />
                  Watch
                </Link>
              </div>
            </div>
          </article>
        </motion.li>
      ))}
    </ul>
  );
}
