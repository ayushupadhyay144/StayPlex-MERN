import { useState, useEffect } from 'react';

export default function PropertyPhotos({ files, onChange }) {

    const [previews, setPreviews] = useState([]);
    const [error, setError] = useState('');

    useEffect(() => {
        const urls = files.map(file =>
            URL.createObjectURL(file)
        );

        setPreviews(urls);

        return () => {
            urls.forEach(url => URL.revokeObjectURL(url));
        };
    }, [files]);

    function selectPhotos(e) {
        const selected = Array.from(e.target.files);
        e.target.value = '';

        const allFiles = [...files, ...selected];

        if (allFiles.length > 6) {
            setError('Maximum 6 photos allowed.');
            return;
        }

        const validTypes = [
            'image/jpeg',
            'image/png',
            'image/webp'
        ];

        for (const file of selected) {
            if (!validTypes.includes(file.type)) {
                setError('Only JPG, PNG and WebP allowed.');
                return;
            }

            if (file.size > 3 * 1024 * 1024) {
                setError('Each photo must be under 3 MB.');
                return;
            }
        }

        setError('');
        onChange(allFiles);
    }

    function removePhoto(index) {
        onChange(files.filter((_, i) => i !== index));
        setError('');
    }

    return (
        <div className="my-6 space-y-4">

            <h3 className="text-lg font-semibold">
                Property Photos
            </h3>

            <p className="text-sm text-muted-foreground">
                Upload up to 6 photos, maximum 3 MB each.
            </p>

            <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={selectPhotos}
                className="w-full rounded-lg border p-3"
            />

            {error && (
                <p className="text-sm text-red-500">
                    {error}
                </p>
            )}

            <div className="grid grid-cols-2 gap-4 md:grid-cols-3">

                {files.map((file, index) => (
                    <div
                        key={index}
                        className="relative overflow-hidden rounded-xl border"
                    >
                        {previews[index] && (
                            <img
                                src={previews[index]}
                                alt={`Property photo ${index + 1}`}
                                className="h-40 w-full object-cover"
                            />
                        )}

                        <button
                            type="button"
                            onClick={() => removePhoto(index)}
                            className="absolute right-2 top-2 rounded-lg bg-red-600 px-3 py-1 text-white"
                        >
                            Remove
                        </button>
                    </div>
                ))}

            </div>

        </div>
    );
}