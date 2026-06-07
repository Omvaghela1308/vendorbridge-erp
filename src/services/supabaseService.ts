import { supabase, isSupabaseConfigured } from '../supabaseClient';
import type { Vendor, Rfq, Quotation, PurchaseOrder, Invoice, ActivityLog } from '../mockData';

// Helper to check and parse localStorage fallback databases
const getLocalData = <T>(key: string, defaultValue: T): T => {
  const saved = localStorage.getItem(key);
  return saved ? JSON.parse(saved) : defaultValue;
};

const setLocalData = <T>(key: string, data: T): void => {
  localStorage.setItem(key, JSON.stringify(data));
};

export const supabaseService = {
  /**
   * Fetch all initial database sheets in parallel, with local storage fallback
   */
  async fetchInitialData() {
    if (!isSupabaseConfigured) {
      console.log('[Supabase] Offline Mode: Reading initial sheets from localStorage');
      return {
        vendors: getLocalData<Vendor[]>('vendors', []),
        rfqs: getLocalData<Rfq[]>('rfqs', []),
        quotations: getLocalData<Quotation[]>('quotations', []),
        pos: getLocalData<PurchaseOrder[]>('pos', []),
        invoices: getLocalData<Invoice[]>('invoices', []),
        activities: getLocalData<ActivityLog[]>('activities', [])
      };
    }

    try {
      console.log('[Supabase] Fetching dynamic ERP data tables...');
      
      const [
        { data: vendors, error: errV },
        { data: rfqs, error: errR },
        { data: quotations, error: errQ },
        { data: pos, error: errP },
        { data: invoices, error: errI },
        { data: activities, error: errA }
      ] = await Promise.all([
        supabase.from('vendors').select('*'),
        supabase.from('rfqs').select('*'),
        supabase.from('quotations').select('*'),
        supabase.from('purchase_orders').select('*'),
        supabase.from('invoices').select('*'),
        supabase.from('activity_logs').select('*')
      ]);

      if (errV || errR || errQ || errP || errI || errA) {
        console.error('[Supabase] Parallel select error, fallback active', { errV, errR, errQ, errP, errI, errA });
        throw new Error('Database select fail');
      }

      // Format postgres db columns to match frontend camelCase/interfaces
      const formattedVendors: Vendor[] = (vendors || []).map(v => ({
        id: v.id,
        name: v.name,
        contactPerson: v.contact_person || '',
        email: v.email || '',
        phone: v.phone || '',
        country: v.country || '',
        gstNumber: v.gst_number || '',
        status: v.status as any,
        category: v.category || '',
        rating: Number(v.rating || 5.0),
        onboardingDate: v.onboarding_date || '',
        spend: Number(v.spend || 0),
        activeRfqs: Number(v.active_rfqs || 0),
        deliveryRate: Number(v.delivery_rate || 100),
        qualityScore: Number(v.quality_score || 100)
      }));

      const formattedRfqs: Rfq[] = (rfqs || []).map(r => ({
        id: r.id,
        title: r.title,
        description: r.description || '',
        status: r.status as any,
        createdDate: r.created_date || '',
        deadline: r.deadline || '',
        assignedVendors: Array.isArray(r.assigned_vendors) ? r.assigned_vendors : [],
        items: Array.isArray(r.items) ? r.items : []
      }));

      const formattedQuotations: Quotation[] = (quotations || []).map(q => ({
        id: q.id,
        rfqId: q.rfq_id,
        vendorId: q.vendor_id || '',
        vendorName: q.vendor_name || '',
        itemsBids: Array.isArray(q.items_bids) ? q.items_bids : [],
        currency: q.currency as any,
        deliveryDays: Number(q.delivery_days || 0),
        totalAmount: Number(q.total_amount || 0),
        status: q.status as any,
        submittedAt: q.submitted_at || ''
      }));

      const formattedPOs: PurchaseOrder[] = (pos || []).map(p => ({
        id: p.id,
        poNumber: p.po_number,
        rfqId: p.rfq_id || '',
        rfqTitle: p.rfq_title || '',
        quotationId: p.quotation_id || '',
        vendorId: p.vendor_id || '',
        vendorName: p.vendor_name || '',
        amount: Number(p.amount || 0),
        currency: p.currency || 'USD',
        deliveryDays: Number(p.delivery_days || 0),
        createdAt: p.created_at || '',
        status: p.status as any,
        trackingToken: p.tracking_token || '',
        remarks: p.remarks || '',
        items: Array.isArray(p.items) ? p.items : []
      }));

      const formattedInvoices: Invoice[] = (invoices || []).map(i => ({
        id: i.id,
        invoiceNumber: i.invoice_number,
        poNumber: i.po_number,
        vendorId: i.vendor_id || '',
        vendorName: i.vendor_name || '',
        rfqTitle: i.rfq_title || '',
        subtotal: Number(i.subtotal || 0),
        gstAmount: Number(i.gst_amount || 0),
        grandTotal: Number(i.grand_total || 0),
        currency: i.currency || 'USD',
        status: i.status as any,
        createdAt: i.created_at || '',
        dueDate: i.due_date || ''
      }));

      const formattedActivities: ActivityLog[] = (activities || []).map(a => ({
        id: a.id,
        action: a.action,
        module: a.module as any,
        userId: a.user_id || '',
        timestamp: a.timestamp || ''
      })).sort((x, y) => new Date(y.timestamp).getTime() - new Date(x.timestamp).getTime()); // Keep sorted newest first

      return {
        vendors: formattedVendors,
        rfqs: formattedRfqs,
        quotations: formattedQuotations,
        pos: formattedPOs,
        invoices: formattedInvoices,
        activities: formattedActivities
      };
    } catch (e) {
      console.warn('[Supabase] Fetch fail, falling back to local Storage', e);
      return {
        vendors: getLocalData<Vendor[]>('vendors', []),
        rfqs: getLocalData<Rfq[]>('rfqs', []),
        quotations: getLocalData<Quotation[]>('quotations', []),
        pos: getLocalData<PurchaseOrder[]>('pos', []),
        invoices: getLocalData<Invoice[]>('invoices', []),
        activities: getLocalData<ActivityLog[]>('activities', [])
      };
    }
  },

  /**
   * Fetch User Profile detail record
   */
  async fetchProfile(userId: string) {
    if (!isSupabaseConfigured) {
      const users = getLocalData<any[]>('users', []);
      return users.find(u => u.id === userId || u.email === userId) || null;
    }
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();
    
    if (error || !data) return null;
    return {
      id: data.id,
      email: data.email,
      firstName: data.first_name,
      lastName: data.last_name,
      role: data.role,
      phone: data.phone,
      country: data.country,
      info: data.info
    };
  },

  /**
   * Insert new profile details on manual register fallback or triggers check
   */
  async upsertProfile(profile: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: string;
    phone: string;
    country: string;
    info: string;
  }) {
    if (!isSupabaseConfigured) {
      const users = getLocalData<any[]>('users', []);
      const index = users.findIndex(u => u.email === profile.email);
      if (index >= 0) {
        users[index] = { ...users[index], ...profile };
      } else {
        users.push(profile);
      }
      setLocalData('users', users);
      return;
    }

    await supabase.from('profiles').upsert({
      id: profile.id,
      email: profile.email,
      first_name: profile.firstName,
      last_name: profile.lastName,
      role: profile.role,
      phone: profile.phone,
      country: profile.country,
      info: profile.info
    });
  },

  /**
   * Insert a new Vendor profile card
   */
  async createVendor(vendor: Vendor) {
    if (!isSupabaseConfigured) {
      const list = getLocalData<Vendor[]>('vendors', []);
      list.push(vendor);
      setLocalData('vendors', list);
      return;
    }

    await supabase.from('vendors').insert({
      id: vendor.id,
      name: vendor.name,
      contact_person: vendor.contactPerson,
      email: vendor.email,
      phone: vendor.phone,
      country: vendor.country,
      gst_number: vendor.gstNumber,
      status: vendor.status,
      category: vendor.category,
      rating: vendor.rating,
      onboarding_date: vendor.onboardingDate,
      spend: vendor.spend,
      active_rfqs: vendor.activeRfqs,
      delivery_rate: vendor.deliveryRate,
      quality_score: vendor.qualityScore
    });
  },

  /**
   * Create new RFQ specification
   */
  async createRfq(rfq: Rfq) {
    if (!isSupabaseConfigured) {
      const list = getLocalData<Rfq[]>('rfqs', []);
      list.push(rfq);
      setLocalData('rfqs', list);
      return;
    }

    await supabase.from('rfqs').insert({
      id: rfq.id,
      title: rfq.title,
      description: rfq.description,
      status: rfq.status,
      created_date: rfq.createdDate,
      deadline: rfq.deadline,
      assigned_vendors: rfq.assignedVendors,
      items: rfq.items
    });
  },

  /**
   * Update RFQ status
   */
  async updateRfqStatus(rfqId: string, status: string) {
    if (!isSupabaseConfigured) {
      const list = getLocalData<Rfq[]>('rfqs', []);
      const updated = list.map(r => r.id === rfqId ? { ...r, status: status as any } : r);
      setLocalData('rfqs', updated);
      return;
    }

    await supabase.from('rfqs').update({ status }).eq('id', rfqId);
  },

  /**
   * Submit new quotation bid
   */
  async submitQuotation(quote: Quotation) {
    if (!isSupabaseConfigured) {
      const list = getLocalData<Quotation[]>('quotations', []);
      list.push(quote);
      setLocalData('quotations', list);
      return;
    }

    await supabase.from('quotations').insert({
      id: quote.id,
      rfq_id: quote.rfqId,
      vendor_id: quote.vendorId,
      vendor_name: quote.vendorName,
      items_bids: quote.itemsBids,
      currency: quote.currency,
      delivery_days: quote.deliveryDays,
      total_amount: quote.totalAmount,
      status: quote.status,
      submitted_at: quote.submittedAt
    });
  },

  /**
   * Approve or reject a quotation status update
   */
  async updateQuotationStatus(quoteId: string, status: string) {
    if (!isSupabaseConfigured) {
      const list = getLocalData<Quotation[]>('quotations', []);
      const updated = list.map(q => q.id === quoteId ? { ...q, status: status as any } : q);
      setLocalData('quotations', updated);
      return;
    }

    await supabase.from('quotations').update({ status }).eq('id', quoteId);
  },

  /**
   * Close non-approved quotes for the same RFQ automatically
   */
  async rejectOtherQuotes(rfqId: string, approvedQuoteId: string) {
    if (!isSupabaseConfigured) {
      const list = getLocalData<Quotation[]>('quotations', []);
      const updated = list.map(q => 
        q.rfqId === rfqId && q.id !== approvedQuoteId ? { ...q, status: 'Rejected' as const } : q
      );
      setLocalData('quotations', updated);
      return;
    }

    await supabase
      .from('quotations')
      .update({ status: 'Rejected' })
      .eq('rfq_id', rfqId)
      .neq('id', approvedQuoteId);
  },

  /**
   * Create Purchase Order
   */
  async createPO(po: PurchaseOrder) {
    if (!isSupabaseConfigured) {
      const list = getLocalData<PurchaseOrder[]>('pos', []);
      list.push(po);
      setLocalData('pos', list);
      return;
    }

    await supabase.from('purchase_orders').insert({
      id: po.id,
      po_number: po.poNumber,
      rfq_id: po.rfqId,
      rfq_title: po.rfqTitle,
      quotation_id: po.quotationId,
      vendor_id: po.vendorId,
      vendor_name: po.vendorName,
      amount: po.amount,
      currency: po.currency,
      delivery_days: po.deliveryDays,
      status: po.status,
      tracking_token: po.trackingToken,
      remarks: po.remarks,
      items: po.items
    });

    // Automatically increase vendor spend in Supabase
    const { data: vendor } = await supabase
      .from('vendors')
      .select('spend')
      .eq('id', po.vendorId)
      .single();
    
    if (vendor) {
      const newSpend = Number(vendor.spend || 0) + po.amount;
      await supabase.from('vendors').update({ spend: newSpend }).eq('id', po.vendorId);
    }
  },

  /**
   * Create invoice sheet
   */
  async createInvoice(invoice: Invoice) {
    if (!isSupabaseConfigured) {
      const list = getLocalData<Invoice[]>('invoices', []);
      list.push(invoice);
      setLocalData('invoices', list);
      return;
    }

    await supabase.from('invoices').insert({
      id: invoice.id,
      invoice_number: invoice.invoiceNumber,
      po_number: invoice.poNumber,
      vendor_id: invoice.vendorId,
      vendor_name: invoice.vendorName,
      rfq_title: invoice.rfqTitle,
      subtotal: invoice.subtotal,
      gst_amount: invoice.gstAmount,
      grand_total: invoice.grandTotal,
      currency: invoice.currency,
      status: invoice.status,
      due_date: invoice.dueDate
    });
  },

  /**
   * Append Activity logs
   */
  async logActivity(log: ActivityLog) {
    if (!isSupabaseConfigured) {
      const list = getLocalData<ActivityLog[]>('activities', []);
      list.unshift(log); // Add newest first
      setLocalData('activities', list);
      return;
    }

    await supabase.from('activity_logs').insert({
      id: log.id,
      action: log.action,
      module: log.module,
      user_id: log.userId,
      timestamp: log.timestamp
    });
  }
};
