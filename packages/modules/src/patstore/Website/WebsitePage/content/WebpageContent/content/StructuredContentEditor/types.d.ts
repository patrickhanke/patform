import {
	LanguageValue,
	WebpageStructuredNodeMap,
	WebpageStructuredValueEntry
} from "@repo/types";

export type StructuredContentEditorProps = {
	schema: WebpageStructuredNodeMap;
	savedValues: WebpageStructuredValueEntry[];
	onSave: (values: WebpageStructuredValueEntry[]) => void | Promise<void>;
	/** Path prefix for saved values (`de`, `en`). Omitted when entries are stored without a language prefix. */
	language?: LanguageValue;
};
