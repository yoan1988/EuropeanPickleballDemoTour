-- Remove the commission-free CTA note that is no longer displayed on the brands page.
delete from public.ui_translations where key in ('brands.ctaNote1', 'brands.ctaNote2');
