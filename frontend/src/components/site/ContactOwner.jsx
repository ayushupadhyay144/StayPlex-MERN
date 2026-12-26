import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { useUser } from '@/lib/app-state';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

export default function ContactOwner({ propertyId }) {

    const { user, isPending } = useUser();

    const [loading, setLoading] = useState(false);

    const navigate = useNavigate();
    const location = useLocation();

    async function startChat() {

        if (!user) {

            const next = encodeURIComponent(
                location.pathname + location.search
            );

            navigate(`/sign-in?next=${next}`);

            return;
        }

        if (loading) return;

        setLoading(true);

        try {

            const r = await api(
                '/me/conversations',
                'POST',
                {
                    property_id: propertyId
                }
            );

            if (r.error) {

                toast.error(r.error.message);

            } else {

                navigate(
                    `/messages?conversation=${r.data.id}`
                );
            }

        } finally {

            setLoading(false);

        }
    }

    return (

        <Button
            type="button"
            variant="outline"
            className="w-full gap-2"
            disabled={loading || isPending}
            onClick={startChat}
        >

            <MessageCircle size={18} />

            {loading ? 'Opening chat...' : 'Contact Owner'}

        </Button>

    );
}