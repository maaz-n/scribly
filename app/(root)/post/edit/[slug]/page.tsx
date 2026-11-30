import EditPostForm from "@/components/edit-post-form"
import { getPostBySlug } from "@/server/post"
import { notFound } from "next/navigation"

export default async function EditPostPage({ params }: { params: Promise<{ slug: string }> }) {

    const { slug } = await params

    const post = await getPostBySlug(slug)
    if (!post) notFound()

    return (
        <EditPostForm post={post}/>
    )
}
