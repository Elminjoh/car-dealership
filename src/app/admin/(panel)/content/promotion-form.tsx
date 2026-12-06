import type { Promotion } from "@prisma/client";
import type { FormState } from "@/lib/form";
import { toDateInput } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import { ActionForm, CheckboxField, SubmitButton, TextAreaField, TextField } from "@/components/form";
import { ImageInput } from "@/components/image-input";

export function PromotionForm({
  action,
  promo,
}: {
  action: (s: FormState, fd: FormData) => Promise<FormState>;
  promo?: Promotion;
}) {
  return (
    <ActionForm action={action} className="card max-w-3xl space-y-5 p-5">
      <TextField name="title" label="Title" defaultValue={promo?.title} required placeholder="Winter servicing offer" />
      <TextField
        name="slug"
        label="Page address"
        defaultValue={promo?.slug}
        placeholder="winter-offer"
        hint="Leave blank to create it from the title. The page will be at /promotions/<address>."
      />
      <TextAreaField name="summary" label="Short summary" rows={2} defaultValue={promo?.summary} hint="Shown on the homepage banner." />
      <TextAreaField name="body" label="Page content" rows={8} defaultValue={promo?.body} hint="Leave a blank line between paragraphs." />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextField name="ctaLabel" label="Button text" defaultValue={promo?.ctaLabel ?? ""} placeholder="Browse SUVs" />
        <TextField name="ctaUrl" label="Button link" defaultValue={promo?.ctaUrl ?? ""} placeholder="/cars?body=SUV" />
        <TextField name="startsAt" label="Starts (optional)" type="date" defaultValue={toDateInput(promo?.startsAt)} />
        <TextField name="endsAt" label="Ends (optional)" type="date" defaultValue={toDateInput(promo?.endsAt)} />
      </div>
      <div>
        {promo?.imageKey && (
          <div className="mb-3 flex items-center gap-4">
            <img src={mediaUrl(promo.imageKey)} alt="" className="h-20 w-36 rounded-lg object-cover" />
            <CheckboxField name="removeImage" label="Remove image" />
          </div>
        )}
        <ImageInput name="image" label={promo?.imageKey ? "Replace banner image" : "Banner image (optional)"} multiple={false} max={1} />
      </div>
      <div className="space-y-3">
        <CheckboxField name="active" label="Active" hint="Inactive promotions are hidden everywhere." defaultChecked={promo ? promo.active : true} />
        <CheckboxField name="showOnHomepage" label="Show on homepage" defaultChecked={promo ? promo.showOnHomepage : true} />
      </div>
      <SubmitButton>{promo ? "Save promotion" : "Create promotion"}</SubmitButton>
    </ActionForm>
  );
}
