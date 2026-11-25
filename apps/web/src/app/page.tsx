import ApiStatus from "@/components/ApiStatus";

export default function HomePage() {
    return (
        <main className="min-h-screen flex items-center justify-center bg-slate-100">
            <div className="w-full max-w-xl rounded-xl bg-white p-10 shadow-lg">
                <h1 className="text-3xl font-bold text-blue-700">
                    School Management SaaS
                </h1>

                <p className="mt-3 text-slate-600">
                    Welcome to School Management System.
                </p>

                <ApiStatus />
            </div>
        </main>
    );
}