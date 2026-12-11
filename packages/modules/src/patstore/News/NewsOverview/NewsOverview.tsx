"use client";

import { useState, useMemo } from "react";
import {
	generateColumnsFromFields,
	Modal,
	Page,
	Table,
	useCreateColumns,
	usePageData
} from "@repo/ui";
import {
	Filter,
	LanguageValue,
	ModuleOverviewProps,
	NewsClass
} from "@repo/types";
import {
	useDataHandler,
	useFindModuleData,
	filterModuleCategories,
	useFindCategoryPageStates
} from "@repo/provider";

const NewsOverview = ({
	module,
	languages,
	defaultLanguage
}: ModuleOverviewProps<"/entries">) => {
	console.log(module);
	console.log(languages);
	console.log(defaultLanguage);
	const { deleteData } = useDataHandler();
	const [filters, setFilters] = useState<Filter[]>([]);
	const { pageStates, setActivePage, activePage } = useFindCategoryPageStates(
		{
			categories:
				filterModuleCategories(module.categories).categoryIds || [],
			categoryModuleId: filterModuleCategories(module.categories)
				.categoryModuleId,
			filters,
			setFilters
		}
	);

	const [pagination, setPagination] = useState({
		pageIndex: 0,
		pageSize: 10
	});
	const [order, setOrder] = useState<string>("createdAt_DESC");
	const [language, setLanguage] = useState<LanguageValue>(defaultLanguage);
	const {
		data,
		refetch,
		count,
		loading: dataLoading
	} = useFindModuleData<NewsClass>({
		module,
		filters,
		limit: pagination.pageSize,
		skip: pagination.pageIndex * pagination.pageSize,
		order,
		fetchTranslations: defaultLanguage && languages.length > 1
	});
	const [deleteModal, setDeleteModal] = useState<boolean>(false);
	const [selectedRows, setSelectedRows] = useState<string[]>([]);
	const [loading, setLoading] = useState(false);
	const columns = useCreateColumns<NewsClass>({
		data: generateColumnsFromFields(module.fields),
		fields: module.data_fields,
		className: "Entry",
		refetch,
		categories: module.categories,
		currentModule: module,
		initialData: data ?? [],
		languages,
		language
	});
	const { data: pageRows } = usePageData<NewsClass[]>();


	const pageHeaderButtons = useMemo(
		() => [
			{
				text: `${selectedRows.length} ${module.name} löschen`,
				onClick: () => {
					setDeleteModal(true);
				},
				icon: "delete",
				disabled: selectedRows.length === 0
			}
		],
		[selectedRows, module.name]
	);

	console.log(data);

	return (
		<Page
			title={module.name}
			pageHeaderButtons={pageHeaderButtons}
			emptyContent={true}
			createClass={{
				className: "Entry",
				text: `Neue ${module.name} erstellen`,
				fields: module.fields,
				refetch: refetch,
				languages: languages,
				initialState: "draft"
			}}
			pageStates={pageStates}
			setPageState={setActivePage}
			pageState={activePage}
			refetch={refetch}
		>
			<Table
				columns={columns}
				data={pageRows ?? data ?? []}
				loading={dataLoading}
				setPagination={setPagination}
				pagination={pagination}
				rowCount={count}
				filterColumns={module.filters}
				filters={filters}
				setFilters={setFilters}
				selectedRows={selectedRows}
				setSelectedRows={setSelectedRows}
				setOrder={setOrder}
				language={language}
				changeLanguage={setLanguage}
				languages={languages}
				enableRowSelection
			/>
			<Modal
				isOpen={deleteModal}
				cancelButtonHandler={() => setDeleteModal(false)}
				buttonDisabled={[loading, loading]}
				confirmButtonHandler={async () => {
					setLoading(true);
					await Promise.all(
						selectedRows.map(async (objectId) => {
							await deleteData({
								className: "Entry",
								objectId
							});
						})
					);
					await refetch();
					setLoading(false);
					setDeleteModal(false);
				}}
				header={"News löschen"}
			>
				<p>Sind sich Sicher, dass sie die News löschen möchten?</p>
			</Modal>
		</Page>
	);
};

export default NewsOverview;
