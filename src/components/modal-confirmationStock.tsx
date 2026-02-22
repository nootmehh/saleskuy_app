'use client';

import { useEffect, useState } from 'react';
import { X } from 'lucide-react';

import { CustomInput } from './ui/input';
import { DateInput } from './ui/dateInput';
import { CustomButton } from './ui/customButton';
import CustomFileUpload from './ui/customFileUpload';
import RequestReturnModal from './modal-requestReturn';

interface POItem {
	id_po_item: string;
	id_daftar_stok: string;
	quantity: number;
	stock_name: string;
	unit_name: string;
}

interface PODetail {
	id_purchase_order: string;
	order_number: string;
	order_date: string;
	items: POItem[];
}

interface ConfirmationStockModalProps {
	isOpen: boolean;
	onClose: () => void;
	poId: string | null;
	onConfirm?: (payload: { id: string; receivedDate: Date; files: File[] }) => void;
	onRequestReturn?: (payload: {
		id: string;
		returnDate: Date;
		files: File[];
		reason: string;
		items: any[];
	}) => void;
}

export default function ConfirmationStockModal({
	isOpen,
	onClose,
	poId,
	onConfirm,
	onRequestReturn,
}: ConfirmationStockModalProps) {
	const [loading, setLoading] = useState(false);
	const [poDetail, setPODetail] = useState<PODetail | null>(null);
	const [receivedDate, setReceivedDate] = useState<Date>(() => new Date());
	const [files, setFiles] = useState<File[]>([]);
	const [isRequestReturnModalOpen, setIsRequestReturnModalOpen] = useState(false);
	const [hasPendingReturn, setHasPendingReturn] = useState(false);
	const [returnItems, setReturnItems] = useState<any[]>([]);

	useEffect(() => {
		if (isOpen) {
			setReceivedDate(new Date());
		}
	}, [isOpen]);

	useEffect(() => {
		const fetchPODetail = async () => {
			if (!poId || !isOpen) return;

			try {
				setLoading(true);
				const response = await fetch(`/api/order/get-po-id?id=${poId}`);
				const result = await response.json();

				if (response.ok && result.data) {
					const po = result.data;
					setPODetail({
						id_purchase_order: po.id_purchase_order,
						order_number: po.order_number,
						order_date: po.order_date,
						items: po.items || [],
					});
				} else {
					alert(result.message || 'Failed to fetch purchase order details.');
					onClose();
				}

				// Check if there's a pending return request
				const returnCheckResponse = await fetch(`/api/order/request-return?poId=${poId}`);
				const returnCheckResult = await returnCheckResponse.json();
				
				if (returnCheckResponse.ok) {
					setHasPendingReturn(returnCheckResult.hasPendingReturn || false);
					setReturnItems(returnCheckResult.returnItems || []);
				}
			} catch (error) {
				console.error('Error fetching PO details:', error);
				alert('An error occurred while fetching purchase order details.');
				onClose();
			} finally {
				setLoading(false);
			}
		};

		fetchPODetail();
	}, [poId, isOpen, onClose]);

	const formatDate = (dateString: string | null) => {
		if (!dateString) return '-';
		const date = new Date(dateString);
		return date.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
	};

	if (!isOpen) return null;

	return (
		<>
			<div className={`fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 ${isRequestReturnModalOpen ? 'hidden' : ''}`}>
				<div className="bg-white-1 rounded-2xl shadow-lg w-full max-w-3xl max-h-[90vh] flex flex-col">
					<div className="flex justify-between items-center px-6 py-4 border-b border-white-3">
						<h2 className="text-lg font-semibold text-primary-blue">Stock In Confirmation</h2>
						<button
							onClick={onClose}
							className="text-grey-desc hover:text-grey-2 transition-colors"
						>
							<X size={24} />
						</button>
					</div>

					<div className="flex-1 overflow-y-auto px-6 py-4">
						{loading ? (
							<div className="text-center py-8 text-grey-desc">Loading purchase order details...</div>
						) : poDetail ? (
							<div className="flex flex-col gap-6">
								<div className="grid grid-cols-2 gap-4">
									<div className="flex flex-col gap-1">
										<label className="text-sm font-medium text-grey-desc">Order Number</label>
										<p className="text-sm font-semibold text-grey-2">{poDetail.order_number}</p>
									</div>
									<div className="flex flex-col gap-1">
										<label className="text-sm font-medium text-grey-desc">Order Date</label>
										<p className="text-sm font-semibold text-grey-2">{formatDate(poDetail.order_date)}</p>
									</div>
								</div>

								<DateInput
									label="Received Date"
									value={receivedDate}
									onChange={(date) => date && setReceivedDate(date)}
								/>

								<div className="h-px bg-white-3"></div>

								<div className="flex flex-col gap-3">
									<h3 className="text-sm font-semibold text-primary-orange uppercase">Order Items</h3>

									<div className="max-h-64 overflow-y-auto border border-white-3 rounded-lg">
										<table className="w-full">
											<thead className="bg-white-2 sticky top-0">
												<tr>
													<th className="px-3 py-3 text-left text-xs font-semibold text-grey-desc uppercase">No.</th>
													<th className="px-3 py-3 text-left text-xs font-semibold text-grey-desc uppercase">Stock Name</th>
													<th className="px-3 py-3 text-left text-xs font-semibold text-grey-desc uppercase">Quantity</th>
													<th className="px-3 py-3 text-left text-xs font-semibold text-grey-desc uppercase">Unit</th>
												</tr>
											</thead>
											<tbody>
												{poDetail.items.length > 0 ? (
													poDetail.items.map((item, index) => (
														<tr key={item.id_po_item} className="border-t border-white-3">
															<td className="px-3 py-3 text-sm text-grey-2">{index + 1}.</td>
															<td className="px-3 py-3 text-sm text-grey-2">{item.stock_name}</td>
															<td className="px-3 py-3 text-sm text-grey-2">{item.quantity}</td>
															<td className="px-3 py-3 text-sm text-grey-2">{item.unit_name}</td>
														</tr>
													))
												) : (
													<tr>
														<td colSpan={4} className="px-3 py-8 text-center text-sm text-grey-desc">
															No items found
														</td>
													</tr>
												)}
											</tbody>
										</table>
									</div>
								</div>

								<div className="flex flex-col gap-2">
									<label className="text-sm font-medium text-grey-desc">Proof Stock In</label>
									<CustomFileUpload
										accept="image/*"
										multiple={false}
										onFiles={(uploaded) => setFiles(uploaded)}
									/>
								</div>

							{/* Stock Adjustment Summary removed from here, now shown in RequestReturnModal */}
						</div>
					) : null}
				</div>

				<div className="flex flex-col gap-2 px-6 py-4 border-t border-white-3">
					{hasPendingReturn && (
						<p className="text-xs text-orange-600 font-medium">
							⚠️ A return request is already pending for this purchase order							</p>
						)}
						<div className="flex justify-end gap-3">
							<CustomButton
								variant="secondary"
								size="md"
								onClick={() => setIsRequestReturnModalOpen(true)}
								disabled={hasPendingReturn}
							>
								Request Return
							</CustomButton>
							<CustomButton
								variant="primary"
								size="md"
								onClick={() => poDetail && onConfirm?.({
									id: poDetail.id_purchase_order,
									receivedDate,
									files,
								})}
							>
								Confirm
							</CustomButton>
						</div>
					</div>
				</div>
			</div>

			<RequestReturnModal
				isOpen={isRequestReturnModalOpen}
				onClose={() => setIsRequestReturnModalOpen(false)}
				poId={poId}
				onConfirmReturn={(payload) => {
					onRequestReturn?.(payload);
					setIsRequestReturnModalOpen(false);
				}}
			/>
		</>
	);
}
