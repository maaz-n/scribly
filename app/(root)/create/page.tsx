"use client"

import { motion } from "framer-motion"
import { zodResolver } from "@hookform/resolvers/zod"
import { postFormSchema, type PostFormValues } from "@/lib/validation"
import { useForm } from "react-hook-form"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import React, { useState } from "react"
import { createPost } from "@/server/post"
import { toast } from "sonner"
import { useRouter } from "next/navigation"
import RichTextEditor from "@/components/rich-text-editor"
import { ImageUpload } from "@/components/image-upload"
import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"

export default function CreateBlogPage() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)

  const form = useForm<PostFormValues>({
    resolver: zodResolver(postFormSchema),
    defaultValues: {
      imageUrl: "/cover.png",
      title: "",
      slug: "",
      content: "",
      status: "published",
      scheduledFor: "",
    },
  })

  const status = form.watch("status")

  async function onSubmit(values: PostFormValues) {
    try {
      setIsLoading(true)
      // The server derives the author from the session; never trust a client ID.
      const response = await createPost(values)

      if (response.success) {
        toast.success(response.message)
        form.reset()
        router.push(values.status === "published" ? "/explore" : "/posts")
      } else {
        toast.error(response.message)
      }
    } catch (error) {
      console.error(error)
    } finally {
      setIsLoading(false)
    }
  }

  function slugify(title: string) {
    return title
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9-]/g, "")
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
          <h1 className="text-4xl font-bold text-foreground">Create a Blog</h1>
          <p className="mt-3 text-muted-foreground">
            Fill in the details below to publish your blog.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="w-full max-w-fit bg-card text-card-foreground border border-border shadow-lg rounded-2xl p-8"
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
                          const slug = slugify(e.target.value)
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
                  <span>
                    {status === "published" ? "Publish blog" : status === "draft" ? "Save draft" : "Schedule blog"}
                  </span>
                )}
              </Button>
            </form>
          </Form>
        </motion.div>
      </div>
    </section>
  )
}
