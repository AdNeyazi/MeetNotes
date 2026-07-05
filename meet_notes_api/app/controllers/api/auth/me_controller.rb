module Api
  module Auth
    class MeController < BaseController
      before_action :authenticate_user!

      def show
        render json: user_json(current_user), status: :ok
      end
    end
  end
end
