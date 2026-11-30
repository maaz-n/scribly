"use client"

import React, { useState } from 'react'
import SearchBar from './search-bar'
import { Post } from '@/db/schema'
import PostCard from './post-card'
import Pagination from './pagination'

interface PostsAndAuthors {
  posts: {
    post: Post,
    authorName: string,
    snippet?: string,
  }[]
  searchTerm: string
}

const POSTS_PER_PAGE = 6;

export default function PostsList({ posts, searchTerm }: PostsAndAuthors) {

  // Remounted with `key={searchTerm}` by the page, so this resets on search.
  const [currentPage, setCurrentPage] = useState(1)

  const startIndex = (currentPage - 1) * POSTS_PER_PAGE
  const endIndex = startIndex + POSTS_PER_PAGE

  const currentPosts = posts.slice(startIndex, endIndex)
  const totalPages = Math.ceil(posts.length / POSTS_PER_PAGE)
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1)

  return (
    <>
      <SearchBar key={searchTerm} className="mb-5 mx-auto" defaultValue={searchTerm} />
      {currentPosts.length > 0 ? (

        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {currentPosts.map(({ post, authorName, snippet }) => (
            <PostCard
              key={post.id}
              title={post.title}
              content={post.content}
              snippet={snippet}
              imageUrl={post.imageUrl}
              authorName={authorName}
              slug={post.slug}
            />
          ))}
        </div>
      ) : (
        <div className='text-center mt-25 text-xl'>There are no posts to show</div>
      )
      }

      <Pagination pages={pages} currentPage={currentPage} setCurrentPage={setCurrentPage} />

    </>
  )
}
