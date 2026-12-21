import { donationBadge } from '../labels';

describe('donationBadge', () => {
  it('shows a refunded donation as refunded, whatever its status', () => {
    expect(donationBadge({ status: 'Cancelled', paymentStatus: 'refunded' })).toEqual({
      status: 'Cancelled',
      label: 'Refunded',
    });
    expect(donationBadge({ status: 'Completed', paymentStatus: 'refunded' }).label).toBe('Refunded');
  });

  it('keeps the plain status for paid donations and "waiting" for unpaid pledges', () => {
    expect(donationBadge({ status: 'Received', paymentStatus: 'paid' })).toEqual({ status: 'Received' });
    expect(donationBadge({ status: 'Pledged', paymentStatus: 'pending' }).status).toBe('Waiting');
  });
});
