import { FC, useCallback, useEffect, useMemo, useState } from "react";
import { AppModuleEditFilterProps } from "../types";
import { Select, StatelessToggle } from "@repo/ui";
import { cloneDeep, set } from "lodash-es";
import filterOperators from "../constants/filterOperators";
import type { ModuleFilter, ModuleFilterPath } from "../types";
import { generateInitialFields } from "../../AppModuleEditFields";
import generateFieldTypes from "../functions/generateFieldTypes";
import { ModuleField, ModuleFilterType } from "@repo/types";
import CreateOptions from "./CreateOptions";

type FilterFieldOption = {
	value: string;
	label: string;
	type: ModuleFilterType;
	connected_class?: string;
	isModule?: boolean;
};

const isFieldOption = (option: unknown): option is FilterFieldOption => {
	if (!option || typeof option !== "object") return false;
	const candidate = option as FilterFieldOption;
	return typeof candidate.value === "string" && !!candidate.type;
};

const AppModuleEditFilter: FC<AppModuleEditFilterProps> = ({
	filter,
	onChange,
	modulePath,
	modules,
	settingsFields,
	dataFields,
	additionnalFields
}) => {
	const [localFilter, setLocalFilter] = useState<ModuleFilter>(() =>
		cloneDeep(filter)
	);

	useEffect(() => {
		onChange(localFilter);
	}, [localFilter, onChange]);

	const changeHandler = useCallback(
		(keys: ModuleFilterPath[], value: unknown[]) => {
			setLocalFilter((current) => {
				const next = cloneDeep(current);
				keys.forEach((key, index) => {
					set(next, key, value[index]);
				});
				return next;
			});
		},
		[]
	);

	const fieldOptions = useMemo(() => {
		const fields: ModuleField[] = generateInitialFields([], modulePath);
		const fieldArray: FilterFieldOption[] = [
			{ value: "label", label: "Label", type: "string" },
			{ value: "data", label: "Data", type: "search" },
			{ value: "settings", label: "Settings", type: "search" }
		];

		fields.forEach((field) => {
			const type = generateFieldTypes(field.type);
			if (type) {
				fieldArray.push({
					value: field.id,
					label: field.label,
					type
				});
			}
		});

		return fieldArray;
	}, [modulePath]);

	const moduleOptions = useMemo<FilterFieldOption[]>(
		() =>
			modules.map((item) => ({
				value: `module:${item.value}`,
				label: item.label,
				type: "ids",
				connected_class: item.connected_class,
				isModule: true
			})),
		[modules]
	);

	const fieldSelectOptions = useMemo(
		() =>
			[
				fieldOptions.length
					? { label: "Felder", options: fieldOptions }
					: null,
				moduleOptions.length
					? { label: "Module", options: moduleOptions }
					: null
			].filter((group) => group !== null),
		[fieldOptions, moduleOptions]
	);

	const operatorTemplateOptions = useMemo(() => {
		const options: NonNullable<
			AppModuleEditFilterProps["additionnalFields"]
		> = [];

		if (localFilter.field === "data") {
			dataFields.forEach((item) => {
				options.push({
					value: item.id,
					label: `${item.label} (Data)`,
					search_path: item.name,
					type: item.type
				});
			});
		} else if (localFilter.field === "settings") {
			settingsFields.forEach((item) => {
				options.push({
					value: item.id,
					label: `${item.label} (Settings)`,
					search_path: item.name,
					type: item.type
				});
			});
		}

		if (additionnalFields) {
			additionnalFields.forEach((item) => {
				options.push({
					value: item.value,
					label: item.label,
					search_path: item.search_path,
					type: item.type
				});
			});
		}

		return options;
	}, [localFilter.field, settingsFields, dataFields, additionnalFields]);

	const selectField = useCallback((option: unknown) => {
		if (!isFieldOption(option)) return;

		setLocalFilter((current) => {
			const next = cloneDeep(current);

			if (option.isModule && option.connected_class) {
				next.field = "categories";
				next.type = "ids";
				next.operator = "in";
				next.options = { class_name: option.connected_class };
				return next;
			}

			next.field = option.value;
			next.type = option.type;
			if (next.options?.class_name) {
				const rest = { ...next.options };
				delete rest.class_name;
				if (Object.keys(rest).length === 0) {
					delete next.options;
				} else {
					next.options = rest;
				}
			}
			const operators = filterOperators(option.type);
			if (!operators.some((item) => item.value === next.operator)) {
				next.operator = (operators[0]?.value ||
					"equalTo") as ModuleFilter["operator"];
			}
			return next;
		});
	}, []);

	const selectedModule =
		localFilter.field === "categories" && localFilter.type === "ids"
			? moduleOptions.find(
					(item) =>
						item.connected_class === localFilter.options?.class_name
				) || null
			: null;
	const selectedField =
		selectedModule ||
		fieldOptions.find((item) => item.value === localFilter.field) ||
		null;
	const classIsSetByModule = Boolean(
		selectedModule && localFilter.options?.class_name
	);

	return (
		<div>
			<h3>{localFilter.label || localFilter.field || "Neuer Filter"}</h3>
			<div>
				<label>Label</label>
				<input
					type="text"
					defaultValue={filter.label}
					placeholder="Anzeigename für den Filter"
					onChange={(e) => changeHandler(["label"], [e.target.value])}
				/>
			</div>
			<div>
				<Select
					label="Feld"
					options={fieldSelectOptions}
					value={selectedField}
					onChange={selectField}
				/>
			</div>
			<div>
				<Select
					key={localFilter.type}
					label="Operator"
					options={filterOperators(localFilter.type)}
					value={localFilter.operator}
					onChange={(option) => {
						if (!option?.value) return;
						changeHandler(["operator"], [option.value]);
					}}
				/>
			</div>
			{(localFilter.type === "pointer" ||
				localFilter.type === "id" ||
				localFilter.type === "ids") &&
			!classIsSetByModule ? (
				<div>
					<Select
						label="Pointer Klasse"
						options={modules}
						value={
							modules.find(
								(item) =>
									item.connected_class ===
									localFilter.options?.class_name
							) || null
						}
						onChange={(option) => {
							if (!option?.connected_class) return;
							changeHandler(
								["options"],
								[
									{
										...localFilter.options,
										class_name: option.connected_class
									}
								]
							);
						}}
					/>
				</div>
			) : null}
			{localFilter.type === "search" && (
				<div>
					<label>Suchfeld</label>
					<Select
						key={localFilter.field}
						label="Operator-Template"
						options={operatorTemplateOptions}
						value={
							operatorTemplateOptions.find(
								(item) =>
									item.search_path ===
									localFilter.options?.search_path
							) || null
						}
						onChange={(option) => {
							if (!option) return;
							changeHandler(
								["options"],
								[
									{
										...localFilter.options,
										search_path: option.search_path,
										type: option.type
									}
								]
							);
						}}
					/>
					{localFilter.options?.type === "select" && (
						<div>
							<label>Select Optionen</label>
							<CreateOptions
								filter={localFilter}
								changeHandler={changeHandler}
							/>
						</div>
					)}
				</div>
			)}
			{localFilter.type === "string" && (
				<>
					<div>
						<label>Feste Werte</label>
						<StatelessToggle
							value={localFilter.options?.fixed || false}
							onChange={(value) =>
								changeHandler(["options.fixed"], [value])
							}
						/>
					</div>
					<div>
						{localFilter.options?.fixed && (
							<div>
								<label>Select Optionen</label>
								<CreateOptions
									filter={localFilter}
									changeHandler={changeHandler}
								/>
							</div>
						)}
					</div>
				</>
			)}
		</div>
	);
};

export default AppModuleEditFilter;
