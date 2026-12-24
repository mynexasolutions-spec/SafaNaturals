import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { BLOG_POSTS } from '@/constants/journal'

type Props = { params: Promise<{ slug: string }> }

export function generateStaticParams() {
  return BLOG_POSTS.map(({ slug }) => ({ slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const post = BLOG_POSTS.find((p) => p.slug === slug)
  if (!post) return {}
  return {
    title: post.title,
    description: post.excerpt,
    alternates: { canonical: `/blog/${slug}` },
    openGraph: { type: 'article', title: post.title, description: post.excerpt, images: [post.image] },
  }
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params
  const post = BLOG_POSTS.find((p) => p.slug === slug)
  if (!post) notFound()

  return (
    <article className="bg-[#FDF6EF] px-4 pb-16 pt-6 sm:px-6 lg:pt-10">
      <div className="mx-auto max-w-3xl">
        <Link href="/blog" className="inline-flex min-h-11 items-center gap-2 font-semibold text-[#5B3A0A] hover:underline">
          All articles
        </Link>
        <h1 className="mt-2 font-serif text-4xl font-bold leading-[1.1] text-[#1E120D] sm:text-5xl">{post.title}</h1>
        <p className="mt-3 text-[#5A433B]">{post.readTime}</p>
        <div className="relative mt-6 aspect-[3/2] overflow-hidden rounded-[1.75rem]">
          <Image src={post.image} alt="" fill priority sizes="(max-width: 800px) 100vw, 768px" className="object-cover object-[center_30%]" />
        </div>
        {post.sections.map((section) => (
          <section key={section.heading} className="mt-8 text-lg leading-relaxed text-[#3E2A20]">
            <h2 className="font-serif text-2xl font-bold text-[#1E120D] sm:text-3xl">{section.heading}</h2>
            {section.paragraphs.map((text) => (
              <p key={text} className="mt-3">
                {text}
              </p>
            ))}
          </section>
        ))}
        <Link href="/shop" className="mt-10 inline-flex min-h-12 items-center gap-3 rounded-full bg-[#1E120D] px-7 font-bold text-white hover:bg-[#3A2015]">
          Shop seeds 
        </Link>
      </div>
    </article>
  )
}
