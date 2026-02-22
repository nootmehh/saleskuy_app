'use client';

import { useEffect, useState } from 'react';
import { X } from 'lucide-react';

import { CustomInput } from './ui/input';
import { DateInput } from './ui/dateInput';
import { CustomButton } from './ui/customButton';
import CustomFileUpload from './ui/customFileUpload';

interface POItem {
	id_po_item: string;
	id_daftar_stok: string;
	quantity: number;
	stock_name: string;
	unit_name: string;
	returnAmount: number;
}

interface PODetail {
	id_purchase_order: string;
	order_number: string;
	order_date: string;
	items: POItem[];
}

interface RequestReturnModalProps {
	isOpen: boolean;
	onClose: () => void;
	poId: string | null;
	onConfirmReturn?: (payload: {
		id: string;
		returnDate: Date;
		files: File[];
		reason: string;
		items: POItem[];
	}) => void;
}

export default function RequestReturnModal({
	isOpen,
	onClose,
	poId,
	onConfirmReturn,
}: RequestReturnModalProps) {
	const [loading, setLoading] = useState(false);
	const [poDetail, setPODetail] = useState<PODetail | null>(null);
	const [receivedDate, setReceivedDate] = useState<Date>(() => new Date());
	const [returnDate, setReturnDate] = useState<Date>(() => new Date());
	const [stockInFiles, setStockInFiles] = useState<File[]>([]);
	const [returnFiles, setReturnFiles] = useState<File[]>([]);
	const [activeProofTab, setActiveProofTab] = useState<'stockin' | 'return'>('stockin');
	const [reason, setReason] = useState('');

	useEffect(() => {
		if (isOpen) {
			setReceivedDate(new Date());
			setReturnDate(new Date());
			setReason('');
			setStockInFiles([]);
			setReturnFiles([]);
			setActiveProofTab('stockin');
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
						items: (po.items || []).map((item: any) => ({
							...item,
							returnAmount: 0,
						})),
					});
				} else {
					alert(result.message || 'Failed to fetch purchase order details.');
					onClose();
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

	const handleReturnAmountChange = (itemId: string, value: string) => {
		if (!poDetail) return;

		const numValue = parseInt(value) || 0;
		setPODetail({
			...poDetail,
			items: poDetail.items.map((item) =>
				item.id_po_item === itemId
					? { ...item, returnAmount: Math.max(0, Math.min(numValue, item.quantity)) }
					: item
			),
		});
	};

	const formatDate = (dateString: string | null) => {
		if (!dateString) return '-';
		const date = new Date(dateString);
		return date.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
	};

	const handleConfirmReturn = () => {
		if (!poDetail) return;
		if (stockInFiles.length === 0 || returnFiles.length === 0) {
			alert('Please upload both Stock In Proof and Return Proof.');
			return;
		}
		// Only send items with returnAmount > 0, and send returnAmount as a number
		const itemsToReturn = poDetail.items
			.filter((item) => Number(item.returnAmount) > 0)
			.map((item) => ({
				id_po_item: item.id_po_item,
				id_daftar_stok: item.id_daftar_stok,
				quantity: item.quantity,
				stock_name: item.stock_name,
				unit_name: item.unit_name,
				returnAmount: Number(item.returnAmount),
			}));
		if (itemsToReturn.length === 0) {
			alert('Please enter at least one return amount.');
			return;
		}
		onConfirmReturn?.({
			id: poDetail.id_purchase_order,
			returnDate,
			files: [...stockInFiles, ...returnFiles],
			reason,
			items: itemsToReturn,
		});
	};

	if (!isOpen) return null;

	return (
		<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
			<div className="bg-white-1 rounded-2xl shadow-lg w-full max-w-3xl max-h-[90vh] flex flex-col">
				<div className="flex justify-between items-center px-6 py-4 border-b border-white-3">
					<h2 className="text-lg font-semibold">
						<span className="text-grey-2">Stock In</span>
						<span className="text-grey-2 mx-2">{'>'}</span>
						<span className="text-primary-orange">Request Return</span>
					</h2>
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


							<div className="grid grid-cols-2 gap-4">
								<DateInput
									label="Received Date"
									value={receivedDate}
									onChange={(date) => date && setReceivedDate(date)}
								/>
								<DateInput
									label="Return Date"
									value={returnDate}
									onChange={(date) => date && setReturnDate(date)}
								/>
							</div>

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
												<th className="px-3 py-3 text-left text-xs font-semibold text-grey-desc uppercase">Return Amount</th>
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
														<td className="px-3 py-3">
															<CustomInput
																type="number"
																min="0"
																max={item.quantity}
																value={item.returnAmount.toString()}
																onChange={(e) => handleReturnAmountChange(item.id_po_item, e.target.value)}
																className="w-24"
															/>
														</td>
													</tr>
												))
											) : (
												<tr>
													<td colSpan={5} className="px-3 py-8 text-center text-sm text-grey-desc">
														No items found
													</td>
												</tr>
											)}
										</tbody>
									</table>
								</div>
							</div>

							{/* Stock Adjustment Summary */}
							<div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-3">
								<h4 className="text-sm font-semibold text-primary-blue mb-2">Stock Adjustment Summary</h4>
								<p className="text-xs text-grey-desc mb-2">Items being returned - adjusted amounts will be added to stock:</p>
								<div className="space-y-1">
									{poDetail.items.map((item) => {
										const amountToAdd = item.quantity - item.returnAmount;
										return (
											<p key={item.id_po_item} className="text-sm text-grey-2">
												<span className="font-medium">{item.stock_name}:</span> Return {item.returnAmount} {item.unit_name},
												<span className="text-primary-orange font-semibold"> {amountToAdd} {item.unit_name}</span> will be added to stock
											</p>
										);
									})}
								</div>
							</div>

							<div className="flex flex-col gap-2">
								<label className="text-sm font-medium text-grey-desc">Reason</label>
								<CustomInput
									placeholder="Enter reason for return"
									value={reason}
									onChange={(e) => setReason(e.target.value)}
									className="w-full"
								/>
							</div>

							{/* Proof Tab Group */}
							<div className="flex flex-col gap-2">
								<div className="flex gap-2 mb-2">
									<button
										type="button"
										className={`px-4 py-2 rounded-t-lg font-medium text-sm border-b-2 ${activeProofTab === 'stockin' ? 'border-primary-orange text-primary-orange bg-white' : 'border-white-3 text-grey-2 bg-white-2'}`}
										onClick={() => setActiveProofTab('stockin')}
									>
										Stock In Proof
									</button>
									<button
										type="button"
										className={`px-4 py-2 rounded-t-lg font-medium text-sm border-b-2 ${activeProofTab === 'return' ? 'border-primary-orange text-primary-orange bg-white' : 'border-white-3 text-grey-2 bg-white-2'}`}
										onClick={() => setActiveProofTab('return')}
									>
										Return Proof
									</button>
								</div>
								{/* Always render both uploaders, but only show the active one */}
								<div style={{ display: activeProofTab === 'stockin' ? 'block' : 'none' }}>
									<label className="text-sm font-medium text-grey-desc">Stock In Proof</label>
									<CustomFileUpload
										accept="image/*"
										multiple={false}
										onFiles={setStockInFiles}
									/>
									{stockInFiles.length === 0 && <p className="text-xs text-red-500 mt-1">Required</p>}
								</div>
								<div style={{ display: activeProofTab === 'return' ? 'block' : 'none' }}>
									<label className="text-sm font-medium text-grey-desc">Return Proof</label>
									<CustomFileUpload
										accept="image/*"
										multiple={false}
										onFiles={setReturnFiles}
									/>
									{returnFiles.length === 0 && <p className="text-xs text-red-500 mt-1">Required</p>}
								</div>
							</div>
						</div>
					) : null}
				</div>

				<div className="flex justify-end gap-3 px-6 py-4 border-t border-white-3">
					<CustomButton
						variant="ghost"
						size="md"
						onClick={onClose}
					>
						Cancel
					</CustomButton>
					<CustomButton
						variant="primary"
						size="md"
						onClick={handleConfirmReturn}
						disabled={stockInFiles.length === 0 || returnFiles.length === 0}
					>
						Confirm Return
					</CustomButton>
				</div>
			</div>
		</div>
	);
}
