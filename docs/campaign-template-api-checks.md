# Campaign template integration checks

The local API returned HTTP 401 to unauthenticated reads. The builder uses the existing frontend contracts. Verify these checks in an authenticated test tenant before rollout.

## Existing endpoints

- GET `useradmin/Userlookuplist/` should return Template Channel, Template Category and Template Status rows with Values and optional Defaultvalue. Missing choices block creation and show a retry action.
- GET `superadmin/CommunicationTemplatelistwithoutpaginaton/` should return active templates for the requested module and channel. Test both `campaign` and `partner_recruitment`. Confirm rows include the full body, subject, attachments, button fields and metadata. The gallery copies existing active templates. No separate starter catalog is assumed.
- GET `superadmin/CommunicationTemplateListwithPagination/` should include those same fields for edit and preview.
- POST and PATCH `superadmin/CommunicationTemplateCRUD/` should return the saved template. Confirm POST creates a new ID when copying, and PATCH changes only the selected ID.

## Round-trip check

Create a test email with a banner, formatted text, a personalized greeting and a button. Save, reload the list, edit the message, save and reopen. Verify that the API preserves the wrapper attribute `data-campaign-email="1"`, its direct child `data-message="1"`, the banner image and the separate CTA fields. If the backend strips those attributes, the editor falls back to text-block editing. Agree on a versioned editor document field if HTML sanitization removes the structure. Keep sanitization enabled.

## Capabilities to confirm

- Confirm permitted personalization keys and per-channel availability. The current picker uses the existing frontend variables and example values.
- Confirm whether a dedicated starter catalog exists and how it is scoped to a tenant and module.
- Confirm image storage, request size limits and support for embedded images in delivered emails. The current editor reads banner files locally.
- Confirm whether a single-recipient test-send endpoint exists. The builder does not call the campaign send endpoint for previews.
