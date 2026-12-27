import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, get } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

export default function PropertyReviews({ propertyId, user }) {

    const qc = useQueryClient();

    const [rating, setRating] = useState(5);
    const [comment, setComment] = useState('');
    const [saving, setSaving] = useState(false);

    const reviews = useQuery({
        queryKey: ['property-reviews', propertyId],
        queryFn: () => get(`/properties/${propertyId}/reviews`)
    });

    const eligibility = useQuery({
        queryKey: ['review-eligibility', propertyId, user?.id],
        queryFn: () => get(`/me/properties/${propertyId}/review`),
        enabled: Boolean(user?.id)
    });

    async function submit(e) {

        e.preventDefault();

        if (saving) return;

        setSaving(true);

        try {

            const r = await api(
                `/me/properties/${propertyId}/review`,
                'POST',
                {
                    rating,
                    comment: comment.trim()
                }
            );

            if (r.error) {
                toast.error(r.error.message);
            } else {

                toast.success('Review published successfully');

                setComment('');

                await qc.invalidateQueries({
                    queryKey: ['review-eligibility', propertyId]
                });

                await qc.invalidateQueries({
                    queryKey: ['property-reviews', propertyId]
                });
            }

        } catch (error) {
            toast.error(error.message || 'Unable to submit review');
        } finally {
            setSaving(false);
        }
    }

    return (

        <section className="my-8 space-y-5 rounded-2xl border bg-card p-5">

            <h2 className="text-xl font-semibold">
                Guest Reviews & Ratings
            </h2>

            {reviews.isLoading && <p>Loading reviews...</p>}

            {reviews.error && (
                <p className="text-sm text-red-600">
                    {reviews.error.message}
                </p>
            )}

            <div className="flex flex-wrap items-center gap-3">

                <span className="text-3xl font-bold">
                    {reviews.data?.total_reviews
                        ? reviews.data.average_rating.toFixed(1)
                        : '—'}
                </span>

                <div>

                    <p className="text-xl text-amber-500">
                        {'★'.repeat(Math.round(reviews.data?.average_rating || 0))}
                        {'☆'.repeat(5 - Math.round(reviews.data?.average_rating || 0))}
                    </p>

                    <p className="text-sm text-muted-foreground">
                        {reviews.data?.total_reviews || 0} reviews
                    </p>

                </div>

            </div>

            {reviews.data?.total_reviews === 0 && (
                <p className="text-sm text-muted-foreground">
                   No reviews yet.
                </p>
            )}

            {reviews.data?.reviews?.map((review, index) => (

                <article
                    key={index}
                    className="rounded-xl border p-4"
                >

                    <div className="flex flex-wrap justify-between gap-2">

                        <p className="font-medium text-amber-500">
                            {'★'.repeat(review.rating)}
                            {'☆'.repeat(5 - review.rating)}
                        </p>

                        <span className="text-sm text-muted-foreground">
                            Verified booking or tenancy
                        </span>

                    </div>

                    <p className="mt-2 whitespace-pre-wrap break-words text-sm">
                        {review.comment}
                    </p>

                </article>

            ))}

            {!user && (
                <p className="text-sm text-muted-foreground">
                    Sign in to check your review eligibility.
                </p>
            )}

            {user && eligibility.isLoading && (
                <p>Checking review eligibility...</p>
            )}

            {eligibility.error && user && (
                <p className="text-sm text-red-600">
                    {eligibility.error.message}
                </p>
            )}

            {user && eligibility.data?.eligible === false && (

                <div className="rounded-lg bg-secondary p-3 text-sm">

                    <p>{eligibility.data.reason}</p>

                    {eligibility.data.review && (
                        <p className="mt-2 capitalize">
                           Your review status: {eligibility.data.review.status === 'approved'
    ? 'Published'
    : eligibility.data.review.status === 'rejected'
        ? 'Removed'
        : eligibility.data.review.status}
                        </p>
                    )}

                </div>
            )}

            {user && eligibility.data?.eligible && (

                <form
                    onSubmit={submit}
                    className="space-y-4 rounded-xl border p-4"
                >

                    <h3 className="font-semibold">
                        Write a Review
                    </h3>

                    <div className="flex flex-wrap gap-2">

                        {[1, 2, 3, 4, 5].map(value => (

                            <button
                                key={value}
                                type="button"
                                aria-label={`${value} star rating`}
                                aria-pressed={rating === value}
                                onClick={() => setRating(value)}
                                className={`text-3xl ${value <= rating
                                        ? 'text-amber-500'
                                        : 'text-muted-foreground'
                                    }`}
                            >
                                ★
                            </button>

                        ))}

                    </div>

                    <p className="text-sm">
                        Selected rating: {rating}/5
                    </p>

                    <textarea
                        value={comment}
                        onChange={e => setComment(e.target.value)}
                        placeholder="Share your experience..."
                        className="min-h-28 w-full rounded-lg border bg-background p-3 text-sm"
                        minLength={10}
                        maxLength={1000}
                        required
                    />

                    <p className="text-xs text-muted-foreground">
                        {comment.length}/1000 characters
                    </p>

                    <Button
                        type="submit"
                        disabled={saving || comment.trim().length < 10}
                    >
                        {saving ? 'Submitting...' : 'Submit Review'}
                    </Button>

                </form>

            )}

        </section>
    );
}