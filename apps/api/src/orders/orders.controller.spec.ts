import { NewsletterService } from "../newsletter/newsletter.service";
import { CreateOrderDto } from "./dto/create-order.dto";
import { OrdersController } from "./orders.controller";
import { OrdersService } from "./orders.service";

describe("OrdersController newsletter opt-in", () => {
  const submit = jest.fn();
  const subscribe = jest.fn();
  const controller = new OrdersController(
    { submit } as unknown as OrdersService,
    { subscribe } as unknown as NewsletterService,
  );
  const order = (newsletter?: boolean) =>
    ({
      locale: "ru",
      paymentMethod: "CARD",
      customer: {
        name: "Aram",
        email: "buyer@example.test",
        phone: "+37400000000",
        address: "Yerevan",
      },
      items: [],
      ...(newsletter === undefined ? {} : { newsletter }),
    }) as CreateOrderDto;

  beforeEach(() => {
    jest.clearAllMocks();
    submit.mockResolvedValue({ kind: "CARD_PAYMENT_PENDING" });
  });

  it("subscribes only when the checkbox was ticked", async () => {
    await controller.submit(order(), "key-1");
    await controller.submit(order(false), "key-2");
    expect(subscribe).not.toHaveBeenCalled();

    await controller.submit(order(true), "key-3");
    expect(subscribe).toHaveBeenCalledWith({
      email: "buyer@example.test",
      locale: "ru",
      source: "checkout",
    });
  });

  it("does not subscribe when the order fails", async () => {
    submit.mockRejectedValue(new Error("rejected"));
    await expect(controller.submit(order(true), "key-4")).rejects.toThrow();
    expect(subscribe).not.toHaveBeenCalled();
  });
});
