import { Language, LanguageValue } from "@repo/types";

export const languages: Language[] = [
	{
		label: "Deutsch",
		value: "de"
	},
	{
		label: "Englisch",
		value: "en"
	}
];

export const languages_short: Language[] = [
	{
		label: "DE",
		value: "de"
	},
	{
		label: "EN",
		value: "en"
	}
];

/**
 * Reads a stored language tag as `de` or `en`.
 * A regional suffix on an older tag is ignored.
 */
export const plainLanguage = (
	lang: string | undefined
): LanguageValue | undefined => {
	if (!lang) {
		return undefined;
	}
	const code = lang.trim().toLowerCase().split(/[-_]/)[0];
	if (code === "de" || code === "en") {
		return code;
	}
	return undefined;
};

export const plainLanguages = (
	langs: readonly string[] | undefined
): LanguageValue[] => [
	...new Set(
		(langs ?? [])
			.map((lang) => plainLanguage(lang))
			.filter((lang): lang is LanguageValue => lang !== undefined)
	)
];
