"use client"

import React, { useState } from 'react'
import { Button } from './ui/button'
import { Heart } from 'lucide-react'
import { likePost, unlikePost } from '@/server/post'
import { toast } from 'sonner'

interface LikeButtonProps {
    likesCount?: number,
    likeState?: boolean,
    postId: string,
}

const LikeButton = ({ likesCount, likeState, postId }: LikeButtonProps) => {

    const [isLiked, setIsLiked] = useState(likeState ?? false)
    const [likesLocal, setLikesLocal] = useState(likesCount ?? 0)

    const handleLike = async () => {
        // The session decides who is liking; the browser only sends the post ID.
        const response = isLiked
            ? await unlikePost(postId)
            : await likePost(postId)

        if (!response.success) {
            toast.error(response.message)
            return
        }

        setIsLiked(!isLiked)
        setLikesLocal((count) => count + (isLiked ? -1 : 1))
    }

    return (
        <Button variant={"ghost"} className="flex items-center gap-2 text-gray-600 dark:text-gray-300 hover:text-red-500 transition-colors" onClick={handleLike}>
            <Heart className="w-5 h-5" fill={isLiked ? "red" : "transparent"} strokeWidth={isLiked ? "0" : "2"}/>
            <span>{likesLocal} {likesLocal === 1 ? "Like" : "Likes"}</span>
        </Button>
    )
}

export default LikeButton
