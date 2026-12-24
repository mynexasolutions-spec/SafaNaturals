import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { PageBody, PageHeader } from '@/components/storefront/InfoPage'
import { BLOG_POSTS } from '@/constants/journal'

export const metadata: Metadata = {
  title: 'Blog',
  description: 'Simple guides to eating, soaking, storing and roasting edible seeds.',
  alternates: { canonical: '/blog' },
}

export default function BlogPage() {
  return (
    <>
      <PageHeader eyebrow="Our Blog" title="Seeds, made" accent="simple" intro="Short, practical guides to getting more out of your seeds." />
      <PageBody>
        <ul data-reveal="each" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {BLOG_POSTS.map((post) => (
            <li key={post.slug}>
              <Link href={`/blog/${post.slug}`} className="group block h-full overflow-hidden rounded-[1.5rem] bg-white shadow-sm transition-shadow hover:shadow-xl">
                <span className="relative block aspect-[3/2] overflow-hidden">
                  <Image src={post.image} alt="" fill sizes="(max-width: 640px) 100vw, 380px" className="object-cover object-[center_30%] transition-transform duration-700 group-hover:scale-105" />
                </span>
                <span className="block p-6">
                  <span className="text-sm font-semibold text-[#8F5806]">{post.readTime}</span>
                  <span className="mt-1.5 block font-serif text-2xl font-bold leading-tight text-[#1E120D]">{post.title}</span>
                  <span className="mt-2 block leading-relaxed text-[#4A352B]">{post.excerpt}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </PageBody>
    </>
  )
}
