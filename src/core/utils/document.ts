// Minimum fields required to tell document types apart
export interface DocumentTypeFields {

  content_type?: string | null;

  meta_data?: { protocol?: string } | null;

}

/** TEI XML documents determined by content type */
export const isTeiDocument = (document: DocumentTypeFields) =>
  document.content_type === 'text/xml';

/**
 * Remote IIIF sources determined by protocol. (they have no content type)
 */
export const isIIIFDocument = (document: DocumentTypeFields) =>
  Boolean(document.meta_data?.protocol?.startsWith('IIIF'));

/**
 * Image files uploaded to a built-in IIIF server (self-hosted cantaloupe
 * deployments). These get image/* content types and have no protocol
 */
export const isUploadedImageDocument = (document: DocumentTypeFields) =>
  Boolean(document.content_type?.startsWith('image/'));

/** True for all images: remote IIIF sources or uploaded image files */
export const isImageDocument = (document: DocumentTypeFields) =>
  isIIIFDocument(document) || isUploadedImageDocument(document);
