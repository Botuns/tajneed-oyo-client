import { CreateOfficeForm } from "@/components/create-office-form";

export default function CreateOfficePage() {
  return (
    <div className="container mx-auto max-w-2xl py-4 sm:py-10">
      <div className="mb-8">
        <h1 className="text-2xl font-bold sm:text-3xl">Create New Office</h1>
        <p className="text-muted-foreground">
          Set up a new office or department in OYO ILAQA (Amila)
        </p>
      </div>
      <CreateOfficeForm />
    </div>
  );
}
