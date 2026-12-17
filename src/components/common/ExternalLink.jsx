import { safeHref } from "../../utils/url.js";

// An <a> that opens in a new tab and renders nothing unless `href` is a real
// http(s) URL. Use it for every link whose URL comes from the API.
export default function ExternalLink({ href, children, ...rest }) {
  const safe = safeHref(href);
  if (!safe) return null;
  return (
    <a href={safe} target="_blank" rel="noopener noreferrer" {...rest}>
      {children}
    </a>
  );
}
