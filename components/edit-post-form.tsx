"use client"
import React, { useState } from 'react'
import { motion } from "framer-motion"
import { Input } from "@/components/ui/input"
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form"
import { zodResolver } from "@hookform/resolvers/zod"
import { postFormSchema, type PostFormValues } from "@/lib/validation"
import { effectiveStatus } from "@/lib/post-status"
import { useForm } from "react-hook-form"
import { Post } from '@/db/schema'
import { updatePost } from '@/server/post'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'
import RichTextEditor from './rich-text-editor'
import { ImageUpload } from './image-upload'
import { Button } from './ui/button'
import { Loader2 } from 'lucide-react'


interface EditPostFormProps {
    post: Post
}

const EditPostForm = ({ post }: EditPostFormProps) => {
    const router = useRouter()
    const [isLoading, setIsLoading] = useState(false)
    function slugify(title: string) {
        const slug = title.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "")
        return slug
    }

    const { id, title, content, imageUrl, slug } = post

    // A due scheduled post is live already — show it as published so the form
    // doesn't reject its (now past) scheduledFor value.
    const currentStatus = effectiveStatus(post)
    const scheduledFor = currentStatus === "scheduled" ? post.scheduledFor : null

    const toLocalInput = (date: Date | null) => {
        if (!date) return ""
        const pad = (n: number) => String(n).padStart(2, "0")
        return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
    }

    const form = useForm<PostFormValues>({
        resolver: zodResolver(postFormSchema),
        defaultValues: {
            imageUrl,
            title,
            slug,
            content,
            status: currentStatus,
            scheduledFor: toLocalInput(scheduledFor),
        },
    })

    const status = form.watch("status")

    async function onSubmit(values: PostFormValues) {
        try {
            setIsLoading(true)
            const response = await updatePost({ id, ...values })
            if (response.success) {
                toast.success(response.message)
                router.push(values.status === "published" ? `/post/${slug}` : "/posts")
            } else {
                toast.error(response.message)
            }
        } catch (error) {
            console.error(error)
        } finally {
            setIsLoading(false)
        }

    }

    return (
        <section className="min-h-screen pt-40 bg-background py-16 px-6">
            <div className="max-w-5xl mx-auto">
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                    className="text-center mb-12"
                >
                    <h1 className="text-4xl font-bold text-foreground">
                        Edit your post
                    </h1>
                    <p className="mt-3 text-muted-foreground">
                        Modify the details below to edit your post.
                    </p>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, y: 40 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6 }}
                    className="w-full bg-card text-card-foreground border border-border shadow-lg rounded-2xl p-8"
                >
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                            <FormField
                                control={form.control}
                                name="imageUrl"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Image URL</FormLabel>
                                        <FormControl>
                                            <ImageUpload value={field.value} onChange={field.onChange} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="title"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Title</FormLabel>
                                        <FormControl>
                                            <Input
                                                placeholder="Enter the title of your blog..."
                                                {...field}
                                                onChange={(e) => {
                                                    field.onChange(e.target.value)
                                                    const title = e.target.value
                                                    const slug = slugify(title)
                                                    form.setValue("slug", slug)
                                                }}
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="slug"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>URL slug</FormLabel>
                                        <FormControl>
                                            <Input disabled {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="content"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Content</FormLabel>
                                        <FormControl>
                                            <RichTextEditor value={field.value} onChange={field.onChange} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="status"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>When to publish</FormLabel>
                                        <FormControl>
                                            <select
                                                {...field}
                                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                                            >
                                                <option value="published">Publish now</option>
                                                <option value="draft">Save as draft</option>
                                                <option value="scheduled">Schedule for later</option>
                                            </select>
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            {status === "scheduled" && (
                                <FormField
                                    control={form.control}
                                    name="scheduledFor"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Publish at</FormLabel>
                                            <FormControl>
                                                <Input type="datetime-local" {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            )}

                            <Button
                                type="submit"
                                className="w-1/4 mx-auto block font-semibold"
                                disabled={isLoading}
                            >
                                {isLoading ? (
                                    <div className="flex items-center gap-2 justify-center">
                                        <Loader2 className="animate-spin" />
                                        <span>Saving...</span>
                                    </div>
                                ) : (
                                    <span>Save post</span>
                                )}
                            </Button>
                        </form>
                    </Form>
                </motion.div>
            </div>
        </section>

    )
}

export default EditPostForm