import stripe
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.db.session import get_db
from app.models.domain import User, Organization, PlanType
from app.api.deps import get_current_active_user
from app.core.config import settings

router = APIRouter()
stripe.api_key = settings.STRIPE_API_KEY

@router.post("/create-checkout-session")
async def create_checkout_session(
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    try:
        # Create a checkout session
        # We use a dummy price id or product data for testing purposes
        checkout_session = stripe.checkout.Session.create(
            payment_method_types=['card'],
            line_items=[
                {
                    'price_data': {
                        'currency': 'usd',
                        'product_data': {
                            'name': 'PRO Plan Subscription',
                            'description': 'Unlock 10 workflows and 10,000 executions',
                        },
                        'unit_amount': 2900, # $29.00
                        'recurring': {'interval': 'month'}
                    },
                    'quantity': 1,
                },
            ],
            mode='subscription',
            success_url=f"{settings.FRONTEND_URL}/?success=true",
            cancel_url=f"{settings.FRONTEND_URL}/?canceled=true",
            client_reference_id=str(current_user.organization_id),
        )
        return {"url": checkout_session.url}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/webhook")
async def stripe_webhook(request: Request, db: AsyncSession = Depends(get_db)):
    payload = await request.body()
    sig_header = request.headers.get('stripe-signature')

    try:
        if settings.STRIPE_WEBHOOK_SECRET:
            event = stripe.Webhook.construct_event(
                payload, sig_header, settings.STRIPE_WEBHOOK_SECRET
            )
        else:
            import json
            event = stripe.Event.construct_from(json.loads(payload), stripe.api_key)
    except ValueError as e:
        raise HTTPException(status_code=400, detail="Invalid payload")
    except stripe.error.SignatureVerificationError as e:
        raise HTTPException(status_code=400, detail="Invalid signature")

    if event['type'] == 'checkout.session.completed':
        session = event['data']['object']
        org_id = session.get('client_reference_id')
        
        if org_id:
            org = await db.scalar(select(Organization).where(Organization.id == org_id))
            if org:
                org.plan = PlanType.PRO
                await db.commit()

    return {"status": "success"}

# Mock endpoint for local testing without Stripe CLI
@router.post("/mock-upgrade")
async def mock_upgrade(
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    org = await db.scalar(select(Organization).where(Organization.id == current_user.organization_id))
    if org:
        org.plan = PlanType.PRO
        await db.commit()
    return {"message": "Mock upgrade successful. You are now on the PRO plan."}
