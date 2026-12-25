import Image from 'next/image'
import Link from 'next/link'
import { PageBody, PageHeader } from '@/components/storefront/InfoPage'
import { getBlogPosts } from '@/lib/journal'
import { getSite, pageMetadata } from '@/lib/site'

export const generateMetadata = () => pageMetadata('blogPage', '/blog')

export default async function BlogPage() {
  const [posts, { blogPage }] = await Promise.all([getBlogPosts(), getSite()])

  return (
    <>
      <PageHeader content={blogPage} />
      <PageBody>
        <ul data-reveal="each" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <li key={post.slug}>
              <Link href={`/blog/${post.slug}`} className="group block h-full overflow-hidden rounded-[1.5rem] bg-white shadow-sm transition-shadow hover:shadow-xl">
                <span className="relative block aspect-[3/2] overflow-hidden">
                  <Image src={post.image} alt="" fill sizes="(max-width: 640px) 100vw, 380px" className="object-cover object-[center_30%] transition-transform duration-700 group-hover:scale-105" />
                </span>
                <span className="block p-6">
                  <span className="text-sm font-semibold text-gold-text">{post.read_time}</span>
                  <span className="mt-1.5 block font-serif text-2xl font-bold leading-tight text-forest">{post.title}</span>
                  <span className="mt-2 block leading-relaxed text-body">{post.excerpt}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </PageBody>
    </>
  )
}
